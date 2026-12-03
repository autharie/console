import type { Schemas } from '@/api/api.client'

import type { UptimeDay } from '../types'

export const AVAILABILITY_DAYS = 90
export const WARN_THRESHOLD = 0.99

const LABEL = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

export function statusOf(uptime: number | null | undefined): UptimeDay['status'] {
  if (uptime === null || uptime === undefined) return 'na'
  if (uptime >= 1) return 'ok'
  return uptime >= WARN_THRESHOLD ? 'wa' : 'er'
}

export function minutesText(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60))
  if (minutes < 120) return `${minutes} min`
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`
}

export function noteOf(day: Schemas.DailyAvailability): string {
  if (day.uptime === null || day.uptime === undefined) return 'No data'
  if (day.down_seconds > 0) return `Down ${minutesText(day.down_seconds)}`
  return 'Operational'
}

const dayStart = (t: number) => Date.parse(`${new Date(t).toISOString().slice(0, 10)}T00:00:00Z`)

export function toUptimeDays(
  history: Schemas.AvailabilityHistory,
  now: number,
  length = AVAILABILITY_DAYS
): UptimeDay[] {
  const byDay = new Map(history.days.map((d) => [d.day.slice(0, 10), d]))
  const today = dayStart(now)
  return Array.from({ length }, (_, i) => {
    const t = today - (length - 1 - i) * 864e5
    const day = byDay.get(new Date(t).toISOString().slice(0, 10))
    const date = LABEL.format(new Date(t))
    if (!day) return { status: 'na', date, note: 'No data' }
    return { status: statusOf(day.uptime), date, note: noteOf(day) }
  })
}

export type AvailabilitySummary = { label: string; value: string }[]

export function summaryOf(history: Schemas.AvailabilityHistory): AvailabilitySummary {
  const incidents = history.days.filter((d) => d.failed > 0 || d.down_seconds > 0).length
  const downtime = history.days.reduce((a, d) => a + d.down_seconds, 0)
  const uptime =
    history.uptime === null || history.uptime === undefined
      ? '—'
      : `${(Math.floor(history.uptime * 10000) / 100).toFixed(2)}%`
  return [
    { label: 'Uptime, 90 days', value: uptime },
    { label: 'Days with incidents', value: String(incidents) },
    { label: 'Total downtime', value: downtime > 0 ? minutesText(downtime) : '0 min' },
  ]
}
