import { describe, expect, it } from 'vitest'

import {
  aggregationOf,
  dailySeries,
  deltaPercent,
  downsample,
  headline,
  previousWindow,
  windowOf,
} from './usage'

const bucket = (iso: string, value: number) => ({ bucket: iso, value })

describe('usage', () => {
  const window = {
    from: Date.parse('2026-12-02T00:00:00Z'),
    until: Date.parse('2026-12-02T04:00:00Z'),
  }

  it('sums request-like metrics and takes the last value of active users', () => {
    expect(aggregationOf('req')).toBe('sum')
    expect(aggregationOf('mau')).toBe('last')
  })

  it('downsamples minute buckets and leaves missing slots at zero', () => {
    const buckets = [
      bucket('2026-12-02T00:10:00Z', 3),
      bucket('2026-12-02T00:50:00Z', 4),
      bucket('2026-12-02T02:30:00Z', 10),
    ]
    expect(downsample(buckets, window, 4, 'sum').map((p) => p.v)).toEqual([7, 0, 10, 0])
    expect(downsample(buckets, window, 4, 'last').map((p) => p.v)).toEqual([4, 0, 10, 0])
  })

  it('ignores buckets outside the window', () => {
    expect(
      downsample(
        [bucket('2026-12-01T23:59:00Z', 5), bucket('2026-12-02T04:00:00Z', 5)],
        window,
        4,
        'sum'
      ).map((p) => p.v)
    ).toEqual([0, 0, 0, 0])
  })

  it('computes the headline', () => {
    const buckets = [bucket('2026-12-02T00:10:00Z', 3), bucket('2026-12-02T00:11:00Z', 9)]
    expect(headline(buckets, 'sum')).toBe(12)
    expect(headline(buckets, 'last')).toBe(9)
    expect(headline([], 'sum')).toBe(0)
  })

  it('computes deltas against the previous window', () => {
    expect(deltaPercent(120, 100)).toBe(20)
    expect(deltaPercent(50, 100)).toBe(-50)
    expect(deltaPercent(5, 0)).toBe(0)
    const current = windowOf('24h', Date.parse('2026-12-02T10:00:30Z'))
    expect(current.until).toBe(Date.parse('2026-12-02T10:00:00Z'))
    expect(previousWindow(current)).toEqual({ from: current.from - 864e5, until: current.from })
  })

  it('builds one point per UTC day with the highest value of the day', () => {
    const now = Date.parse('2026-12-03T12:00:00Z')
    const points = dailySeries(
      [
        bucket('2026-12-03T01:00:00Z', 5),
        bucket('2026-12-03T09:00:00Z', 8),
        bucket('2026-12-01T09:00:00Z', 2),
      ],
      3,
      now
    )
    expect(points.map((p) => [p.t.toISOString().slice(0, 10), p.v])).toEqual([
      ['2026-12-01', 2],
      ['2026-12-02', 0],
      ['2026-12-03', 8],
    ])
  })
})
