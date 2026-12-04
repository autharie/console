import type { Schemas } from '@/api/api.client'

import { parseLogQuery, type LogToken } from '../logic/logs'
import type { LogLevel, LogLevelFilter, LogLine, LogRange } from '../types'

export const SEARCH_LIMIT = 200

const LEVELS: Record<string, LogLevel> = {
  trace: 'info',
  debug: 'info',
  info: 'info',
  warn: 'warn',
  warning: 'warn',
  error: 'error',
  fatal: 'error',
}

export const levelOf = (raw: string): LogLevel => LEVELS[raw.toLowerCase()] ?? 'info'

export function deriveLevel(message: string): LogLevel {
  if (/\b(error|fatal|panic|failed|exception)\b/i.test(message)) return 'error'
  if (/\b(warn|warning)\b/i.test(message)) return 'warn'
  return 'info'
}

export const levelFloor = (level: LogLevelFilter): string =>
  level === 'warn' ? 'warn' : level === 'error' ? 'error' : 'trace'

export function lineId(timestamp: string, source: string, message: string): number {
  let h = 5381
  const text = `${timestamp}\u0000${source}\u0000${message}`
  for (let i = 0; i < text.length; i += 1) h = ((h << 5) + h + text.charCodeAt(i)) | 0
  return (h >>> 1) + 1
}

export function toLogLine(hit: Schemas.LogSearchHit): LogLine {
  return {
    id: lineId(hit.timestamp, hit.source, hit.message),
    t: Date.parse(hit.timestamp),
    level: levelOf(hit.level),
    source: hit.source,
    message: hit.message,
    fields: {},
  }
}

export const toLogLines = (hits: ReadonlyArray<Schemas.LogSearchHit>): LogLine[] =>
  hits.map(toLogLine)

export const RANGE_MS: Record<LogRange, number> = { '15m': 9e5, '1h': 36e5, '24h': 864e5 }

export const minuteFloor = (t: number) => Math.floor(t / 60_000) * 60_000

export const windowOf = (range: LogRange, now: number) => {
  const to = minuteFloor(now) + 60_000
  return { from: to - RANGE_MS[range], to }
}

export type SplitQuery = {
  q: string
  level: LogLevelFilter | null
  source: string | null
}

const isLevel = (v: string): v is LogLevel => v === 'info' || v === 'warn' || v === 'error'

export function splitQuery(raw: string): SplitQuery {
  let level: LogLevelFilter | null = null
  let source: string | null = null
  const words: string[] = []
  const push = (t: LogToken) => {
    if (!('key' in t)) return words.push(t.word)
    if (t.key === 'level' && isLevel(t.value)) {
      level = t.value
      return
    }
    if (t.key === 'source') {
      source = t.value
      return
    }
    words.push(t.key === 'trace' ? t.value : `${t.key}=${t.value}`)
  }
  parseLogQuery(raw).forEach(push)
  return { q: words.join(' '), level, source }
}

export type LogHistogram = {
  buckets: Array<{ count: number; errors: number; start: number }>
  from: number
  size: number
  span: number
}

export function histogramOf(
  result: Schemas.LogSearchResult,
  errors: Schemas.LogSearchResult | null
): LogHistogram {
  const starts = result.buckets.map((b) => Date.parse(b.start))
  const size = starts.length > 1 ? (starts[1] ?? 0) - (starts[0] ?? 0) : 60_000
  const errorAt = new Map((errors?.buckets ?? []).map((b) => [Date.parse(b.start), b.count]))
  return {
    buckets: result.buckets.map((b, i) => ({
      count: b.count,
      errors: errors ? (errorAt.get(starts[i] ?? 0) ?? 0) : 0,
      start: starts[i] ?? 0,
    })),
    from: starts[0] ?? 0,
    size,
    span: size * starts.length,
  }
}

export type LineFilter = {
  level: LogLevelFilter
  source: string
  bucket: LogHistogram | null
  index: number | null
}

export function filterLines(lines: LogLine[], filter: LineFilter): LogLine[] {
  const bucket =
    filter.bucket && filter.index !== null ? filter.bucket.buckets[filter.index] : undefined
  return lines.filter((l) => {
    if (filter.level !== 'all' && l.level !== filter.level) return false
    if (filter.source !== 'all' && l.source !== filter.source) return false
    if (bucket && filter.bucket) {
      return l.t >= bucket.start && l.t < bucket.start + filter.bucket.size
    }
    return true
  })
}

export const bucketIndexOf = (histogram: LogHistogram, t: number): number | null => {
  const i = Math.floor((t - histogram.from) / histogram.size)
  return i >= 0 && i < histogram.buckets.length ? i : null
}

export function locateLine(
  lines: LogLine[],
  histogram: LogHistogram,
  line: LogLine,
  step: number
): { bucket: number; limit: number } | null {
  const bucket = bucketIndexOf(histogram, line.t)
  if (bucket === null) return null
  const inBucket = filterLines(lines, {
    level: 'all',
    source: 'all',
    bucket: histogram,
    index: bucket,
  })
  const index = inBucket.findIndex((l) => l.id === line.id)
  return { bucket, limit: Math.max(step, index + 11) }
}

export const sourcesOf = (facets: Schemas.LogFacets | undefined): string[] =>
  (facets?.source ?? []).map((s) => s.value)

export function mergeLive(searched: LogLine[], streamed: LogLine[]): LogLine[] {
  const seen = new Set(searched.map((l) => `${l.t}|${l.source}|${l.message}`))
  const extra = streamed.filter((l) => !seen.has(`${l.t}|${l.source}|${l.message}`))
  return [...extra, ...searched].sort((a, b) => b.t - a.t)
}

export function toStreamLine(line: { at: string; source: string; message: string }): LogLine {
  return {
    id: lineId(line.at, line.source, line.message),
    t: Date.parse(line.at),
    level: deriveLevel(line.message),
    source: line.source,
    message: line.message,
    fields: {},
  }
}

export function matchesWords(line: LogLine, q: string): boolean {
  const needle = q.toLowerCase().trim()
  if (!needle) return true
  const text = `${line.message} ${line.source}`.toLowerCase()
  return needle.split(/\s+/).every((w) => text.includes(w))
}
