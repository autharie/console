import type { Schemas } from '@/api/api.client'
import type { Deployment } from '@/domain/shared/types'
import type { Pt } from '@/lib/seeded'

import type { AvailabilityDay, AvailabilitySummary, DeploymentUsage } from '../types'
import { DAY_MS } from './format'

export const MAU_WINDOW_MINUTES = 43200
export const USAGE_DAYS = 30

export const toDeploymentUsage = (
  activeUsers: number | null | undefined,
  quotas: ReadonlyArray<Schemas.DeploymentQuotaView> | undefined
): DeploymentUsage => {
  const users = quotas?.find((q) => q.kind === 'users')?.quota
  return {
    mau: activeUsers ?? 0,
    maxMau: users?.type === 'limited' ? users.max : 0,
  }
}

export const withUsage = (
  deployment: Deployment,
  usage: DeploymentUsage | undefined,
  realms: number | undefined
): Deployment => ({
  ...deployment,
  mau: usage?.mau ?? deployment.mau,
  maxMau: usage?.maxMau ?? deployment.maxMau,
  realms: realms ?? deployment.realms,
})

const dayOf = (bucket: string) => bucket.slice(0, 10)

export const lastPerDay = (buckets: ReadonlyArray<Schemas.UsageBucketResponse>) => {
  const days = new Map<string, { at: string; value: number }>()
  for (const bucket of buckets) {
    const key = dayOf(bucket.bucket)
    const current = days.get(key)
    if (!current || Date.parse(bucket.bucket) > Date.parse(current.at))
      days.set(key, { at: bucket.bucket, value: bucket.value })
  }
  return new Map([...days].map(([key, v]) => [key, v.value]))
}

export const sumPerDay = (buckets: ReadonlyArray<Schemas.UsageBucketResponse>) => {
  const days = new Map<string, number>()
  for (const bucket of buckets) {
    const key = dayOf(bucket.bucket)
    days.set(key, (days.get(key) ?? 0) + bucket.value)
  }
  return days
}

const mergeDays = (series: ReadonlyArray<ReadonlyMap<string, number>>) => {
  const total = new Map<string, number>()
  for (const day of series)
    for (const [key, value] of day) total.set(key, (total.get(key) ?? 0) + value)
  return total
}

export const mauSeries = (
  perDeployment: ReadonlyArray<ReadonlyArray<Schemas.UsageBucketResponse>>
): Pt[] =>
  [...mergeDays(perDeployment.map(lastPerDay))]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, v]) => ({ t: new Date(`${day}T00:00:00Z`), v }))

export const totalOf = (buckets: ReadonlyArray<Schemas.UsageBucketResponse>) =>
  buckets.reduce((sum, bucket) => sum + bucket.value, 0)

export const usageWindow = (now: number, days = USAGE_DAYS) => ({
  from: new Date(now - days * DAY_MS).toISOString(),
  until: new Date(now).toISOString(),
})

const dayTone = (day: Schemas.DailyAvailability): AvailabilityDay['tone'] => {
  if (day.uptime === null || day.uptime === undefined) return 'neutral'
  if (day.uptime >= 1) return 'ok'
  return day.uptime >= 0.99 ? 'wa' : 'er'
}

const dayLabel = (day: Schemas.DailyAvailability) => {
  if (day.uptime === null || day.uptime === undefined) return 'No data'
  if (day.down_seconds > 0) return `Down ${Math.max(1, Math.round(day.down_seconds / 60))} min`
  return 'Operational'
}

const worse: Record<AvailabilityDay['tone'], number> = { neutral: 0, ok: 1, wa: 2, er: 3 }

const observedChecks = (history: Schemas.AvailabilityHistory) =>
  (history.days ?? []).reduce((sum, day) => sum + day.checks, 0)

const weightedUptime = (histories: ReadonlyArray<Schemas.AvailabilityHistory>) => {
  const measured = histories.flatMap((h) =>
    typeof h.uptime === 'number' ? [{ uptime: h.uptime, weight: observedChecks(h) }] : []
  )
  if (!measured.length) return null
  const total = measured.reduce((sum, m) => sum + m.weight, 0)
  if (total === 0) return measured.reduce((sum, m) => sum + m.uptime, 0) / measured.length
  return measured.reduce((sum, m) => sum + m.uptime * m.weight, 0) / total
}

export const summariseAvailability = (
  histories: ReadonlyArray<Schemas.AvailabilityHistory>
): AvailabilitySummary => {
  const uptime = weightedUptime(histories)
  const byDay = new Map<string, AvailabilityDay>()
  let downSeconds = 0
  let incidents = 0
  for (const history of histories) {
    for (const day of history.days ?? []) {
      downSeconds += day.down_seconds
      if (day.down_seconds > 0) incidents += 1
      const next = { tone: dayTone(day), date: day.day, label: dayLabel(day) }
      const current = byDay.get(day.day)
      if (!current || worse[next.tone] > worse[current.tone]) byDay.set(day.day, next)
    }
  }
  const days = [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-USAGE_DAYS)
  const minutes = Math.round(downSeconds / 60)
  return {
    uptime,
    days,
    caption: incidents
      ? `${incidents} incident${incidents === 1 ? '' : 's'}, ${minutes} min`
      : 'No incident',
  }
}

export const uptimeLabel = (uptime: number | null) =>
  uptime === null ? '—' : `${(uptime * 100).toFixed(2)}%`
