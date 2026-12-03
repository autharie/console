import { NOW, fD, fH, rnd, setSeed, type Pt } from '@/lib/seeded'

import { BASE_USER_COUNT, METRICS, OVERVIEW_RANGES } from '../data/constants'
import type { MetricDef, MetricKey, OverviewRange } from '../types'

const DAY = 864e5

export function genAt(end: number, n: number, step: number, total: number, seed: number): Pt[] {
  setSeed(seed)
  const raw = Array.from({ length: n }, (_, i) => {
    const t = new Date(end - (n - 1 - i) * step)
    const h = t.getHours() + t.getMinutes() / 60
    const day =
      step >= DAY ? 1 : 0.35 + 0.65 * Math.max(0, Math.sin(((h - 6) / 24) * 2 * Math.PI)) ** 0.8
    const weekend = [0, 6].includes(t.getDay()) ? 0.62 : 1
    return { t, v: day * weekend * (0.88 + rnd() * 0.24) * (step >= DAY ? 1 + i * 0.002 : 1) }
  })
  const mean = raw.reduce((a, p) => a + p.v, 0) / n
  return raw.map((p) => ({ t: p.t, v: Math.round(((p.v / mean) * total) / n) }))
}

export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function parseDay(value: string | undefined): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '')
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null
}

export type DayRangeBounds = { min: string; max: string }

export const dayBounds = (days: number): DayRangeBounds => ({
  min: isoDay(new Date(NOW.getTime() - days * DAY)),
  max: isoDay(NOW),
})

export function validateDayRange(from: string, to: string, days: number): string {
  const a = parseDay(from)
  const b = parseDay(to)
  if (!a || !b) return 'Pick both dates.'
  if (from > to) return 'The start cannot be after the end.'
  const { min, max } = dayBounds(days)
  if (from < min || to > max) {
    const lo = parseDay(min)
    const hi = parseDay(max)
    return `Pick days between ${lo ? fD(lo) : min} and ${hi ? fD(hi) : max}.`
  }
  return ''
}

export type OverviewWindow = { a: number; b: number; days: number; step: number; n: number }

export function overviewWindow(range: OverviewRange, from?: string, to?: string): OverviewWindow {
  const start = parseDay(from)
  const end = parseDay(to)
  let a: number
  let b: number
  let days: number
  if (range === 'custom' && start && end) {
    a = start.getTime()
    b = Math.min(NOW.getTime(), end.getTime() + DAY - 1)
    days = Math.max(1 / 24, (b - a) / DAY)
  } else {
    const preset = OVERVIEW_RANGES.find((r) => r.key === range) ?? OVERVIEW_RANGES[2]
    days = preset.days
    b = NOW.getTime()
    a = b - days * DAY
  }
  const step = days <= 2 ? 36e5 : days <= 7 ? 144e5 : DAY
  return { a, b, days, step, n: Math.max(2, Math.round((b - a) / step)) }
}

export const metricValue = (metric: MetricDef, days: number) =>
  metric.kind === 'uniq'
    ? Math.round(BASE_USER_COUNT * Math.pow(days / 30, 0.45))
    : Math.round(metric.perDay * days)

export const metricDelta = (metric: MetricDef, days: number) =>
  (((metric.key.charCodeAt(0) * 31 + Math.round(days)) % 23) - 8) / 2

export const metricOf = (key: MetricKey | undefined) =>
  METRICS.find((m) => m.key === key) ?? METRICS[0]

export function activitySeries(metric: MetricDef, win: OverviewWindow): Pt[] {
  const seed =
    metric.key.charCodeAt(0) * 101 + Math.round(win.days * 7) + (Math.round(win.a / DAY) % 97)
  return genAt(win.b, win.n, win.step, metric.perDay * win.days, seed)
}

export function chartLabels(win: OverviewWindow) {
  const hourly = win.step < DAY
  const lab = hourly
    ? win.days <= 1.2
      ? fH
      : (t: Date) => t.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })
    : fD
  const full = hourly ? (t: Date) => `${fD(t)} ${fH(t)}` : fD
  return { lab, full }
}

export function rangeLabel(range: string, from?: string, to?: string): string {
  const a = parseDay(from)
  const b = parseDay(to)
  if (range !== 'custom' || !a || !b) return 'Custom'
  return from === to ? fD(a) : `${fD(a)} – ${fD(b)}`
}

export function tileSeries() {
  const mau = genAt(NOW.getTime(), 30, DAY, 30 * 3100, 4)
  const hourly = genAt(NOW.getTime(), 24, 36e5, 4804, 17)
  const peak = hourly.reduce((a, p) => (p.v > a.v ? p : a), hourly[0])
  return { mau, hourly, peak, peakIndex: hourly.indexOf(peak) }
}
