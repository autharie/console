import type { FieldValue, LogLevelFilter, LogLine, LogRange } from '../types'

export const LOG_RANGES: Record<
  LogRange,
  { span: number; buckets: number; size: number; label: string }
> = {
  '15m': { span: 9e5, buckets: 60, size: 15e3, label: 'last 15 minutes' },
  '1h': { span: 36e5, buckets: 60, size: 6e4, label: 'last hour' },
  '24h': { span: 864e5, buckets: 48, size: 18e5, label: 'last 24 hours' },
}

export type LogToken = { key: string; value: string } | { word: string }

const TOKEN = /([\w.]+)=("[^"]*"|\S+)|"([^"]+)"|(\S+)/g

export function parseLogQuery(q: string): LogToken[] {
  return Array.from(q.matchAll(TOKEN), (m): LogToken => {
    const [, key, value, phrase, word] = m
    if (key && value)
      return { key: key.toLowerCase(), value: value.replace(/^"|"$/g, '').toLowerCase() }
    return { word: (phrase ?? word ?? '').toLowerCase() }
  })
}

const fieldText = (fields: Record<string, FieldValue>) =>
  Object.entries(fields)
    .map(([k, v]) => `${k}=${v}`)
    .join(' ')

export function matchesTokens(line: LogLine, tokens: LogToken[]): boolean {
  if (!tokens.length) return true
  const text = `${line.message} ${fieldText(line.fields)} ${line.source}`.toLowerCase()
  return tokens.every((t) => {
    if (!('key' in t)) return text.includes(t.word)
    if (t.key === 'level') return line.level === t.value
    if (t.key === 'source') return line.source === t.value
    return String(line.fields[t.key] ?? '').toLowerCase() === t.value
  })
}

export function highlightWords(tokens: LogToken[]): string[] {
  return tokens
    .flatMap((t) =>
      'key' in t ? [t.key === 'level' || t.key === 'source' ? '' : t.value] : [t.word]
    )
    .filter(Boolean)
}

export const quoteValue = (v: FieldValue): string => (/\s/.test(String(v)) ? `"${v}"` : String(v))

export function lineAsJson(l: LogLine): Record<string, FieldValue> {
  return {
    time: new Date(l.t).toISOString(),
    level: l.level,
    source: l.source,
    message: l.message,
    ...l.fields,
  }
}

export type LogFilters = { q: string; level: LogLevelFilter; source: string }

export type LogWindow = {
  from: number
  list: LogLine[]
  buckets: Array<{ count: number; errors: number }>
  bucketOf: (l: LogLine) => number
}

export function windowLines(
  lines: LogLine[],
  end: number,
  range: LogRange,
  filters: LogFilters
): LogWindow {
  const { span, buckets: n, size } = LOG_RANGES[range]
  const from = end - span
  const tokens = parseLogQuery(filters.q)
  const list = lines.filter(
    (l) =>
      l.t > from &&
      (filters.level === 'all' || l.level === filters.level) &&
      (filters.source === 'all' || l.source === filters.source) &&
      matchesTokens(l, tokens)
  )
  const bucketOf = (l: LogLine) => Math.min(n - 1, Math.max(0, Math.floor((l.t - from) / size)))
  const buckets = Array.from({ length: n }, () => ({ count: 0, errors: 0 }))
  list.forEach((l) => {
    const b = buckets[bucketOf(l)]
    if (!b) return
    b.count++
    if (l.level === 'error') b.errors++
  })
  return { from, list, buckets, bucketOf }
}
