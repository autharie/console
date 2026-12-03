import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import {
  bucketIndexOf,
  deriveLevel,
  filterLines,
  histogramOf,
  levelFloor,
  levelOf,
  lineId,
  locateLine,
  matchesWords,
  mergeLive,
  splitQuery,
  toLogLine,
  toStreamLine,
  windowOf,
} from './logs'

const hit = (timestamp: string, level: string, message = 'm', source = 'gateway') =>
  ({ timestamp, level, message, source, deployment_id: 'd' }) as Schemas.LogSearchHit

describe('log lines', () => {
  it('maps API levels to the UI levels', () => {
    expect(levelOf('trace')).toBe('info')
    expect(levelOf('debug')).toBe('info')
    expect(levelOf('WARN')).toBe('warn')
    expect(levelOf('fatal')).toBe('error')
    expect(levelOf('unknown')).toBe('info')
  })

  it('uses a floor so exact levels can be filtered afterwards', () => {
    expect(levelFloor('all')).toBe('trace')
    expect(levelFloor('info')).toBe('trace')
    expect(levelFloor('warn')).toBe('warn')
    expect(levelFloor('error')).toBe('error')
  })

  it('derives a level for stream lines from the text', () => {
    expect(deriveLevel('smtp send failed')).toBe('error')
    expect(deriveLevel('rate limit WARN near')).toBe('warn')
    expect(deriveLevel('token issued')).toBe('info')
  })

  it('builds stable positive ids', () => {
    const a = lineId('2026-12-02T10:00:00Z', 'gateway', 'x')
    expect(a).toBe(lineId('2026-12-02T10:00:00Z', 'gateway', 'x'))
    expect(a).toBeGreaterThan(0)
    expect(a).not.toBe(lineId('2026-12-02T10:00:01Z', 'gateway', 'x'))
    const line = toLogLine(hit('2026-12-02T10:00:00Z', 'error', 'boom'))
    expect(line).toMatchObject({
      t: Date.parse('2026-12-02T10:00:00Z'),
      level: 'error',
      fields: {},
    })
  })

  it('windows with an exclusive end rounded to the minute', () => {
    expect(windowOf('15m', Date.parse('2026-12-02T10:00:30Z'))).toEqual({
      from: Date.parse('2026-12-02T09:46:00Z'),
      to: Date.parse('2026-12-02T10:01:00Z'),
    })
  })
})

describe('query', () => {
  it('sends only free words to the server and keeps level and source local', () => {
    expect(splitQuery('level=error source=gateway "login failed" realm=staff')).toEqual({
      q: 'login failed realm=staff',
      level: 'error',
      source: 'gateway',
    })
  })

  it('searches a trace by its id as free text', () => {
    expect(splitQuery('trace=abc123').q).toBe('abc123')
  })

  it('ignores an unknown level value', () => {
    expect(splitQuery('level=loud')).toEqual({ q: 'level=loud', level: null, source: null })
  })

  it('matches stream lines on every word', () => {
    const line = toStreamLine({
      at: '2026-12-02T10:00:00Z',
      source: 'mailer',
      message: 'send failed',
    })
    expect(matchesWords(line, 'send mailer')).toBe(true)
    expect(matchesWords(line, 'send nope')).toBe(false)
    expect(matchesWords(line, '')).toBe(true)
  })
})

describe('histogram', () => {
  const result = {
    buckets: [
      { start: '2026-12-02T10:00:00Z', count: 4 },
      { start: '2026-12-02T10:00:30Z', count: 6 },
      { start: '2026-12-02T10:01:00Z', count: 0 },
    ],
  } as Schemas.LogSearchResult
  const errors = {
    buckets: [
      { start: '2026-12-02T10:00:30Z', count: 2 },
      { start: '2026-12-02T10:00:00Z', count: 1 },
    ],
  } as Schemas.LogSearchResult

  it('uses the width given by the API and joins the error series by start', () => {
    const h = histogramOf(result, errors)
    expect(h.size).toBe(30_000)
    expect(h.span).toBe(90_000)
    expect(h.buckets.map((b) => [b.count, b.errors])).toEqual([
      [4, 1],
      [6, 2],
      [0, 0],
    ])
  })

  it('finds the bucket of a time', () => {
    const h = histogramOf(result, null)
    expect(bucketIndexOf(h, Date.parse('2026-12-02T10:00:45Z'))).toBe(1)
    expect(bucketIndexOf(h, Date.parse('2026-12-02T09:59:00Z'))).toBeNull()
  })

  it('filters by exact level, source and bucket', () => {
    const h = histogramOf(result, null)
    const lines = [
      toLogLine(hit('2026-12-02T10:00:05Z', 'info')),
      toLogLine(hit('2026-12-02T10:00:40Z', 'warn', 'w', 'mailer')),
      toLogLine(hit('2026-12-02T10:00:50Z', 'error')),
    ]
    expect(
      filterLines(lines, { level: 'warn', source: 'all', bucket: null, index: null })
    ).toHaveLength(1)
    expect(
      filterLines(lines, { level: 'all', source: 'mailer', bucket: null, index: null })
    ).toHaveLength(1)
    expect(filterLines(lines, { level: 'all', source: 'all', bucket: h, index: 1 })).toHaveLength(2)
  })

  it('locates a line to its bucket and a page limit that includes it', () => {
    const h = histogramOf(result, null)
    const lines = Array.from({ length: 80 }, (_, i) =>
      toLogLine(hit('2026-12-02T10:00:40Z', 'info', `m${i}`))
    )
    const found = locateLine(lines, h, lines[70]!, 50)
    expect(found).toEqual({ bucket: 1, limit: 81 })
    expect(locateLine(lines, h, toLogLine(hit('2026-12-02T08:00:00Z', 'info')), 50)).toBeNull()
  })
})

describe('live merge', () => {
  it('drops stream lines already in the search and sorts newest first', () => {
    const searched = [toLogLine(hit('2026-12-02T10:00:00Z', 'info', 'a'))]
    const streamed = [
      toStreamLine({ at: '2026-12-02T10:00:00Z', source: 'gateway', message: 'a' }),
      toStreamLine({ at: '2026-12-02T10:00:05Z', source: 'gateway', message: 'b' }),
    ]
    expect(mergeLive(searched, streamed).map((l) => l.message)).toEqual(['b', 'a'])
  })
})
