import type { ServiceKey, Trace, TraceFilter, TraceSort } from '../types'

export const DURATION_BUCKETS = [
  { lo: 0, hi: 10, label: '< 10 ms' },
  { lo: 10, hi: 50, label: '10–50' },
  { lo: 50, hi: 100, label: '50–100' },
  { lo: 100, hi: 250, label: '100–250' },
  { lo: 250, hi: 500, label: '250–500' },
  { lo: 500, hi: 1000, label: '0.5–1 s' },
  { lo: 1000, hi: 1e9, label: '> 1 s' },
]

export const SERVICE_BG: Record<ServiceKey, string> = {
  gateway: 'bg-subtle',
  api: 'bg-brand',
  db: 'bg-ok',
  crypto: 'bg-wa',
  smtp: 'bg-er',
  policy: 'bg-info',
  cache: 'bg-subtle',
}

export const percentile = (values: number[], p: number): number => {
  if (!values.length) return 0
  const s = [...values].sort((x, y) => x - y)
  return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0
}

export type TraceQuery = {
  q: string
  status: TraceFilter
  bucket: number | null
  sort: TraceSort
}

export function baseTraces(traces: Trace[], q: string, status: TraceFilter): Trace[] {
  const needle = q.toLowerCase().trim()
  return traces.filter(
    (t) =>
      (!needle ||
        `${t.op} ${t.id} ${t.realm} ${t.client} ${t.code}`.toLowerCase().includes(needle)) &&
      (status === 'all' || (status === 'err' ? t.status !== 'ok' : t.duration >= 500))
  )
}

export function listTraces(traces: Trace[], query: TraceQuery): Trace[] {
  const base = baseTraces(traces, query.q, query.status)
  const bucket = query.bucket === null ? undefined : DURATION_BUCKETS[query.bucket]
  const list = bucket ? base.filter((t) => t.duration >= bucket.lo && t.duration < bucket.hi) : base
  return list
    .slice()
    .sort(query.sort === 'time' ? (a, b) => b.t - a.t : (a, b) => b.duration - a.duration)
}

export const selectedTrace = (list: Trace[], id: string | undefined): Trace | null =>
  list.find((t) => t.id === id) ?? list[0] ?? null
