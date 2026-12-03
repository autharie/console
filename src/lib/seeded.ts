export type Pt = { t: Date; v: number }

export type RangeDef = readonly [
  n: number,
  step: number,
  lab: (t: Date) => string,
  full: (t: Date) => string,
]

export const fmt = (n: number): string => n.toLocaleString('en-US')

let seed = 11

export const setSeed = (s: number): void => {
  seed = s
}

export const rnd = (): number => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

export const short = (n: number): string =>
  n >= 1e6
    ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 2).replace(/\.?0+$/, '') + 'M'
    : n >= 1e4
      ? (n / 1e3).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '') + 'K'
      : fmt(Math.round(n))

export const NOW = new Date(2026, 11, 2, 9, 56)

export const fD = (t: Date): string =>
  t.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

export const fH = (t: Date): string =>
  String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0')

export function gen(n: number, step: number, total: number, sd: number, spike = -1): Pt[] {
  seed = sd
  const pts = Array.from({ length: n }, (_, i) => {
    const t = new Date(NOW.getTime() - (n - 1 - i) * step)
    const h = t.getHours() + t.getMinutes() / 60
    const day =
      step >= 864e5 ? 1 : 0.35 + 0.65 * Math.max(0, Math.sin(((h - 6) / 24) * 2 * Math.PI)) ** 0.8
    const wk = [0, 6].includes(t.getDay()) ? 0.62 : 1
    let v = day * wk * (0.88 + rnd() * 0.24) * (step >= 864e5 ? 1 + i * 0.006 : 1)
    if (spike === i) v *= 3.4
    return { t, v }
  })
  const mean = pts.reduce((a, p) => a + p.v, 0) / n
  pts.forEach((p) => {
    p.v = Math.round(((p.v / mean) * total) / n)
  })
  return pts
}

export const RANGE = {
  '24h': [48, 18e5, fH, (t) => fD(t) + ' ' + fH(t)],
  '7d': [
    42,
    144e5,
    (t) => t.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' }),
    (t) => fD(t) + ' ' + fH(t),
  ],
  '30d': [30, 864e5, fD, fD],
} as const satisfies Record<string, RangeDef>

export type RangeKey = keyof typeof RANGE
