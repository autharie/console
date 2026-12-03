import type { Schemas } from '@/api/api.client'
import type { Pt } from '@/lib/seeded'

import type { MetricKey, TrafficRange } from '../types'

export const METRIC_NAMES: Record<MetricKey, string> = {
  req: 'requests',
  sig: 'logins',
  mau: 'active_users',
  tok: 'token_events',
}

export type Aggregation = 'sum' | 'last'

export const aggregationOf = (metric: MetricKey): Aggregation => (metric === 'mau' ? 'last' : 'sum')

export const RANGE_MS: Record<TrafficRange, number> = {
  '24h': 864e5,
  '7d': 7 * 864e5,
  '30d': 30 * 864e5,
}

export const RANGE_WINDOW_MINUTES: Record<TrafficRange, number> = {
  '24h': 1440,
  '7d': 10080,
  '30d': 43200,
}

export const RANGE_POINTS: Record<TrafficRange, number> = { '24h': 24, '7d': 7, '30d': 30 }

const MINUTE = 60_000

export const minuteFloor = (t: number) => Math.floor(t / MINUTE) * MINUTE

export type Window = { from: number; until: number }

export const windowOf = (range: TrafficRange, now: number): Window => {
  const until = minuteFloor(now)
  return { from: until - RANGE_MS[range], until }
}

export const previousWindow = ({ from, until }: Window): Window => ({
  from: from - (until - from),
  until: from,
})

type Sample = { t: number; v: number }

const samplesOf = (buckets: ReadonlyArray<Schemas.UsageBucketResponse>): Sample[] =>
  buckets
    .map((b) => ({ t: Date.parse(b.bucket), v: b.value }))
    .filter((s) => Number.isFinite(s.t))
    .sort((a, b) => a.t - b.t)

export function downsample(
  buckets: ReadonlyArray<Schemas.UsageBucketResponse>,
  window: Window,
  count: number,
  mode: Aggregation
): Pt[] {
  const width = (window.until - window.from) / count
  const slots: Array<{ sum: number; last: number | null }> = Array.from({ length: count }, () => ({
    sum: 0,
    last: null,
  }))
  for (const sample of samplesOf(buckets)) {
    if (sample.t < window.from || sample.t >= window.until) continue
    const slot = slots[Math.min(count - 1, Math.floor((sample.t - window.from) / width))]
    if (!slot) continue
    slot.sum += sample.v
    slot.last = sample.v
  }
  return slots.map((slot, i) => ({
    t: new Date(window.from + (i + 1) * width),
    v: mode === 'sum' ? slot.sum : (slot.last ?? 0),
  }))
}

export function headline(
  buckets: ReadonlyArray<Schemas.UsageBucketResponse>,
  mode: Aggregation
): number {
  const samples = samplesOf(buckets)
  if (!samples.length) return 0
  return mode === 'sum'
    ? samples.reduce((a, s) => a + s.v, 0)
    : Math.max(...samples.map((s) => s.v))
}

export function deltaPercent(current: number, previous: number): number {
  if (previous === 0) return 0
  return Math.round(((current - previous) / previous) * 1000) / 10
}

const dayKey = (t: number) => new Date(t).toISOString().slice(0, 10)

export function dailySeries(
  buckets: ReadonlyArray<Schemas.UsageBucketResponse>,
  days: number,
  now: number
): Pt[] {
  const today = Date.parse(`${dayKey(now)}T00:00:00Z`)
  const byDay = new Map<string, number>()
  for (const s of samplesOf(buckets)) {
    const key = dayKey(s.t)
    byDay.set(key, Math.max(byDay.get(key) ?? 0, s.v))
  }
  return Array.from({ length: days }, (_, i) => {
    const t = today - (days - 1 - i) * 864e5
    return { t: new Date(t), v: byDay.get(dayKey(t)) ?? 0 }
  })
}
