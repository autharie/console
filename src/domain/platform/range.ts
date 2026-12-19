import { fD, fH } from '@/lib/seeded'

export const RANGE_OPTIONS = [
  { value: '24h', label: '24 h', days: 1 },
  { value: '7d', label: '7 days', days: 7 },
  { value: '30d', label: '30 days', days: 30 },
  { value: '90d', label: '90 days', days: 90 },
] as const

export type RangeValue = (typeof RANGE_OPTIONS)[number]['value'] | 'custom'

export const RANGE_VALUES: ReadonlyArray<RangeValue> = [
  ...RANGE_OPTIONS.map((o) => o.value),
  'custom',
]

export type RangeSelection = { range: RangeValue; from?: string; to?: string }

type RangeSearch = { range?: RangeValue; from?: string; to?: string }

export const selectionOf = (search: RangeSearch): RangeSelection => ({
  range: search.range ?? '30d',
  from: search.from,
  to: search.to,
})

export type Window = { a: number; b: number; days: number; step: number; n: number }

const DAY = 864e5

export const iso = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const parseDay = (value: string | undefined): Date | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '')
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null
}

export const historyBounds = (now: number): { min: string; max: string } => ({
  min: iso(new Date(now - 90 * DAY)),
  max: iso(new Date(now)),
})

export function customError(from: string, to: string, now: number): string | null {
  const { min, max } = historyBounds(now)
  if (!parseDay(from) || !parseDay(to)) return 'Pick both dates.'
  if (from > to) return 'The start cannot be after the end.'
  if (from < min || to > max) {
    const lo = parseDay(min)
    const hi = parseDay(max)
    return `Pick days between ${lo ? fD(lo) : ''} and ${hi ? fD(hi) : ''}.`
  }
  return null
}

export function customLabel({ from, to }: RangeSelection): string {
  const a = parseDay(from)
  const b = parseDay(to)
  if (!a || !b) return 'Custom'
  return from === to ? fD(a) : `${fD(a)} – ${fD(b)}`
}

export function windowOf({ range, from, to }: RangeSelection, now: number): Window {
  const a0 = parseDay(from)
  const b0 = parseDay(to)
  let a: number
  let b: number
  let days: number
  if (range === 'custom' && a0 && b0) {
    a = a0.getTime()
    b = Math.min(now, b0.getTime() + DAY - 1)
    days = Math.max(1 / 24, (b - a) / DAY)
  } else {
    const preset = RANGE_OPTIONS.find((o) => o.value === range) ?? RANGE_OPTIONS[2]
    days = preset.days
    b = now
    a = b - days * DAY
  }
  const step = days <= 2 ? 36e5 : days <= 7 ? 144e5 : DAY
  return { a, b, days, step, n: Math.max(2, Math.round((b - a) / step)) }
}

export function labelsOf(w: Window): { lab: (t: Date) => string; full: (t: Date) => string } {
  const hourly = w.step < DAY
  const weekday = (t: Date) => t.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })
  return {
    lab: hourly ? (w.days <= 1.2 ? fH : weekday) : fD,
    full: hourly ? (t) => `${fD(t)} ${fH(t)}` : fD,
  }
}
