import { describe, expect, it } from 'vitest'

import { windowOf } from '../range'
import {
  ACTIVITY_TABS,
  activityQuery,
  formatDuration,
  percentChange,
  parseActivity,
  reservedShare,
} from './activity'

const KEYS = [
  'sign_ins',
  'active_users',
  'requests',
  'deployments_created',
  'support_tickets',
  'failed_provisions',
  'staff_actions',
]

const metric = (key: string, total: number, previous: number) => ({
  key,
  total,
  previous_total: previous,
  points: [
    { at: '2026-12-01T00:00:00Z', value: 1 },
    { at: '2026-12-02T00:00:00Z', value: total },
  ],
})

const body = (keys: string[] = KEYS) => ({
  data: {
    from: '2026-12-01T00:00:00Z',
    to: '2026-12-03T00:00:00Z',
    bucket_seconds: 86400,
    metrics: keys.map((k, i) => metric(k, 10 * (i + 1), i === 1 ? 0 : 5)),
    provisioning: {
      median_seconds: 200,
      points: [
        { at: '2026-12-01T00:00:00Z', median_seconds: null },
        { at: '2026-12-02T00:00:00Z', median_seconds: 45 },
        { at: '2026-12-03T00:00:00Z', median_seconds: 90 },
      ],
    },
  },
})

describe('percentChange', () => {
  it('rounds to one decimal', () => {
    expect(percentChange(115, 100)).toBe(15)
    expect(percentChange(2, 3)).toBe(-33.3)
  })

  it('has no delta when the previous total is 0', () => {
    expect(percentChange(5, 0)).toBeNull()
    expect(percentChange(0, 0)).toBeNull()
  })
})

describe('parseActivity', () => {
  it('keys the metrics and keeps the tab order', () => {
    const view = parseActivity(body())
    expect(ACTIVITY_TABS.map((t) => t.key)).toEqual(KEYS.slice(0, 6))
    expect(view.tabs.map((t) => t.key)).toEqual(KEYS.slice(0, 6))
    expect(view.tabs[0].total).toBe(10)
    expect(view.staff.total).toBe(70)
    expect(view.staff.pts.map((p) => p.v)).toEqual([1, 70])
  })

  it('turns points into dates and values', () => {
    const view = parseActivity(body())
    expect(view.tabs[0].pts[0]).toEqual({ t: new Date('2026-12-01T00:00:00Z'), v: 1 })
  })

  it('computes the delta and drops it when the previous total is 0', () => {
    const view = parseActivity(body())
    expect(view.tabs[0].delta).toBe(100)
    expect(view.tabs[1].delta).toBeNull()
  })

  it('skips null medians in the provisioning sparkline', () => {
    const view = parseActivity(body())
    expect(view.provisioning.median).toBe(200)
    expect(view.provisioning.pts.map((p) => p.v)).toEqual([45, 90])
  })

  it('accepts a null whole-range median', () => {
    const payload = body()
    payload.data.provisioning = { median_seconds: null as unknown as number, points: [] }
    const view = parseActivity(payload)
    expect(view.provisioning.median).toBeNull()
    expect(view.provisioning.pts).toEqual([])
  })

  it('rejects a payload missing a metric', () => {
    expect(() => parseActivity(body(KEYS.slice(1)))).toThrow()
  })

  it('rejects a malformed body', () => {
    expect(() => parseActivity({})).toThrow()
  })
})

describe('formatDuration', () => {
  it('formats seconds and minutes', () => {
    expect(formatDuration(null)).toBe('—')
    expect(formatDuration(45)).toBe('45 s')
    expect(formatDuration(200)).toBe('3 min 20 s')
    expect(formatDuration(120)).toBe('2 min')
    expect(formatDuration(44.6)).toBe('45 s')
  })
})

describe('activityQuery', () => {
  it('maps the window to the request', () => {
    const now = Date.UTC(2026, 11, 19, 10, 0)
    const w = windowOf({ range: '7d' }, now)
    expect(activityQuery(w)).toEqual({
      from: new Date(now - 7 * 864e5).toISOString(),
      to: new Date(now).toISOString(),
      bucket: 14400,
    })
  })

  it('uses hourly, 4 hour and daily buckets', () => {
    const now = Date.UTC(2026, 11, 19, 10, 0)
    expect(activityQuery(windowOf({ range: '24h' }, now)).bucket).toBe(3600)
    expect(activityQuery(windowOf({ range: '30d' }, now)).bucket).toBe(86400)
    expect(activityQuery(windowOf({ range: '90d' }, now)).bucket).toBe(86400)
  })
})

describe('reservedShare', () => {
  it('shares reserved over capacity across planes', () => {
    expect(reservedShare([{ cpu: [2, 8] }, { cpu: [1, 4] }, { cpu: [0, 0] }])).toBe(25)
  })

  it('is null without capacity', () => {
    expect(reservedShare([{ cpu: [0, 0] }])).toBeNull()
    expect(reservedShare([])).toBeNull()
  })
})
