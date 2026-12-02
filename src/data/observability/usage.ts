import type { MetricSeries } from '@/domain/usage/pages/ui/page-usage'
import type { Period, PeriodKey } from '@/domain/usage/periods'
import type { MetricKey, Point } from '@/domain/usage/series'
import { DAY, HOUR, MINUTE } from './seeded'

const METRICS: MetricKey[] = ['requests', 'logins', 'token_events', 'active_users']

/** What the deployment serves per minute at its busiest, per metric. */
const PEAK: Record<MetricKey, number> = {
  requests: 46,
  logins: 2.1,
  token_events: 14,
  active_users: 31,
}

/** Distinct users over the whole period: not a sum of the points beside it. */
export const ACTIVE_USERS: Record<PeriodKey, number> = {
  '1h': 17,
  '24h': 94,
  '7d': 318,
}

/** The same number for the same input, so a chart does not move between renders. */
function noise(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

/** Office hours in UTC, quieter at the weekend. */
function load(at: number): number {
  const date = new Date(at)
  const hour = date.getUTCHours() + date.getUTCMinutes() / 60
  const day = Math.max(0, Math.sin((Math.PI * (hour - 6)) / 14))
  const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6 ? 0.45 : 1

  return (0.3 + 0.7 * day) * weekend
}

/** About twenty minutes ago the connection pool ran dry; traffic fell with it. */
function incident(at: number, now: number): number {
  const ago = (now - at) / MINUTE
  if (ago < 21.5 || ago > 24.5) return 1
  return 0.12
}

/** The data plane stopped reporting for a while: nothing, which is not zero. */
function unreported(at: number, now: number, period: Period): boolean {
  const ago = now - at

  if (period.key === '24h') return ago > 8.4 * HOUR && ago < 9 * HOUR
  if (period.key === '7d') return ago > 4.3 * DAY - 50 * MINUTE && ago < 4.3 * DAY
  return false
}

function pointsFor(metric: MetricKey, period: Period, now: number): Point[] {
  const from = now - period.minutes * MINUTE
  const width = (now - from) / period.slots
  const metricIndex = METRICS.indexOf(metric)

  return Array.from({ length: period.slots }, (_, slot) => {
    const at = from + slot * width
    const middle = at + width / 2

    if (unreported(middle, now, period)) return { at, value: null }

    const level = PEAK[metric] * load(middle) * incident(middle, now)
    const wobble = 0.82 + 0.36 * noise(slot * 7 + metricIndex * 1013 + period.slots)

    // Counts add up over the minutes a slot covers. Active users is a level.
    const minutes = metric === 'active_users' ? 1 : width / MINUTE

    return { at, value: Math.max(0, Math.round(level * wobble * minutes)) }
  })
}

export function usageSeries(period: Period, now: number): MetricSeries[] {
  return METRICS.map((metric) => ({
    metric,
    isLoading: false,
    points: pointsFor(metric, period, now),
  }))
}
