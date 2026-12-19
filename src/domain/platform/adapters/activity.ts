import type { Pt } from '@/lib/seeded'

import type { Window } from '../range'

export type ActivityTab = {
  key: string
  label: string
  unit: string
  direction: 1 | -1
}

export const ACTIVITY_TABS: ReadonlyArray<ActivityTab> = [
  { key: 'sign_ins', label: 'Sign-ins', unit: 'sign-ins', direction: 1 },
  { key: 'active_users', label: 'Active users', unit: 'active users', direction: 1 },
  { key: 'requests', label: 'API requests', unit: 'requests', direction: 1 },
  { key: 'deployments_created', label: 'Deployments created', unit: 'deployments', direction: 1 },
  { key: 'support_tickets', label: 'Support tickets', unit: 'tickets', direction: -1 },
  { key: 'failed_provisions', label: 'Failed provisions', unit: 'failures', direction: -1 },
]

export const ACTIVITY_KEYS: ReadonlyArray<string> = ACTIVITY_TABS.map((t) => t.key)

export type ActivityQuery = { from: string; to: string; bucket: number }

export type ActivitySeries = {
  key: string
  total: number
  previousTotal: number
  delta: number | null
  pts: Pt[]
}

export type ActivityView = {
  tabs: ActivitySeries[]
  staff: { total: number; pts: Pt[] }
  provisioning: { median: number | null; pts: Pt[] }
}

export const activityQuery = (w: Window): ActivityQuery => ({
  from: new Date(w.a).toISOString(),
  to: new Date(w.b).toISOString(),
  bucket: Math.round(w.step / 1000),
})

export const percentChange = (total: number, previous: number): number | null =>
  previous === 0 ? null : Math.round(((total - previous) / previous) * 1000) / 10

export function formatDuration(seconds: number | null): string {
  if (seconds === null) return '—'
  const whole = Math.round(seconds)
  const minutes = Math.floor(whole / 60)
  const rest = whole % 60
  if (minutes === 0) return `${rest} s`
  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} s`
}

export function reservedShare(
  planes: ReadonlyArray<{ cpu: readonly [number, number] }>
): number | null {
  const capacity = planes.reduce((acc, p) => acc + p.cpu[1], 0)
  if (capacity <= 0) return null
  const reserved = planes.reduce((acc, p) => acc + (p.cpu[1] > 0 ? p.cpu[0] : 0), 0)
  return Math.round((reserved / capacity) * 100)
}

const fail = (field: string): never => {
  throw new Error(`Malformed activity response: ${field}`)
}

const record = (value: unknown, field: string): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : fail(field)

const num = (value: unknown, field: string): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fail(field)

const text = (value: unknown, field: string): string =>
  typeof value === 'string' ? value : fail(field)

const list = (value: unknown, field: string): unknown[] =>
  Array.isArray(value) ? value : fail(field)

const date = (value: unknown, field: string): Date => {
  const d = new Date(text(value, field))
  return Number.isNaN(d.getTime()) ? fail(field) : d
}

const pointOf = (raw: unknown): Pt => {
  const p = record(raw, 'points[]')
  return { t: date(p.at, 'points.at'), v: num(p.value, 'points.value') }
}

const seriesOf = (raw: unknown): ActivitySeries & { key: string } => {
  const m = record(raw, 'metrics[]')
  const total = num(m.total, 'metrics.total')
  const previousTotal = num(m.previous_total, 'metrics.previous_total')
  return {
    key: text(m.key, 'metrics.key'),
    total,
    previousTotal,
    delta: percentChange(total, previousTotal),
    pts: list(m.points, 'metrics.points').map(pointOf),
  }
}

const nullableNum = (value: unknown, field: string): number | null =>
  value === null || value === undefined ? null : num(value, field)

export function parseActivity(body: unknown): ActivityView {
  const data = record(record(body, 'body').data, 'data')
  const series = list(data.metrics, 'metrics').map(seriesOf)
  const byKey = (key: string) => series.find((s) => s.key === key) ?? fail(`metrics.${key}`)
  const provisioning = record(data.provisioning, 'provisioning')
  const staff = byKey('staff_actions')
  return {
    tabs: ACTIVITY_TABS.map((t) => byKey(t.key)),
    staff: { total: staff.total, pts: staff.pts },
    provisioning: {
      median: nullableNum(provisioning.median_seconds, 'provisioning.median_seconds'),
      pts: list(provisioning.points, 'provisioning.points').flatMap((raw) => {
        const p = record(raw, 'provisioning.points[]')
        const v = nullableNum(p.median_seconds, 'provisioning.points.median_seconds')
        return v === null ? [] : [{ t: date(p.at, 'provisioning.points.at'), v }]
      }),
    },
  }
}
