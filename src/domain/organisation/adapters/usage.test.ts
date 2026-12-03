import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'
import type { Deployment } from '@/domain/shared/types'

import {
  lastPerDay,
  mauSeries,
  sumPerDay,
  summariseAvailability,
  toDeploymentUsage,
  totalOf,
  uptimeLabel,
  withUsage,
} from './usage'

const bucket = (at: string, value: number): Schemas.UsageBucketResponse => ({ bucket: at, value })

describe('deployment usage', () => {
  it('reads active users and the users quota', () => {
    expect(
      toDeploymentUsage(1200, [
        { kind: 'users', quota: { type: 'limited', max: 5000 }, enforced: true, overridden: false },
        { kind: 'policies', quota: { type: 'limited', max: 3 }, enforced: true, overridden: false },
      ])
    ).toEqual({ mau: 1200, maxMau: 5000 })
    expect(
      toDeploymentUsage(null, [
        { kind: 'users', quota: { type: 'unlimited' }, enforced: true, overridden: false },
      ])
    ).toEqual({ mau: 0, maxMau: 0 })
    expect(toDeploymentUsage(undefined, undefined)).toEqual({ mau: 0, maxMau: 0 })
  })

  it('overlays usage and realms on a deployment, keeping defaults while loading', () => {
    const base = { id: 'd', mau: 0, maxMau: 0, realms: 0 } as Deployment
    expect(withUsage(base, { mau: 3, maxMau: 10 }, 2)).toMatchObject({
      mau: 3,
      maxMau: 10,
      realms: 2,
    })
    expect(withUsage(base, undefined, undefined)).toMatchObject({ mau: 0, maxMau: 0, realms: 0 })
  })
})

describe('usage series', () => {
  const a = [
    bucket('2026-12-01T01:00:00Z', 5),
    bucket('2026-12-01T23:00:00Z', 9),
    bucket('2026-12-02T10:00:00Z', 4),
  ]
  const b = [bucket('2026-12-01T12:00:00Z', 1)]

  it('takes the last active-users value of each day and sums deployments', () => {
    expect([...lastPerDay(a)]).toEqual([
      ['2026-12-01', 9],
      ['2026-12-02', 4],
    ])
    expect(mauSeries([a, b]).map((p) => [p.t.toISOString().slice(0, 10), p.v])).toEqual([
      ['2026-12-01', 10],
      ['2026-12-02', 4],
    ])
  })

  it('compares bucket instants, not ISO strings', () => {
    const last = lastPerDay([
      bucket('2026-12-01T23:00:00+01:00', 1),
      bucket('2026-12-01T22:30:00Z', 2),
    ])
    expect(last.get('2026-12-01')).toBe(2)
  })

  it('sums event metrics', () => {
    expect([...sumPerDay(a)]).toEqual([
      ['2026-12-01', 14],
      ['2026-12-02', 4],
    ])
    expect(totalOf(a)).toBe(18)
    expect(totalOf([])).toBe(0)
  })
})

describe('availability summary', () => {
  const day = (d: string, uptime: number | null, down: number): Schemas.DailyAvailability => ({
    day: d,
    checks: 10,
    failed: 0,
    down_seconds: down,
    uptime,
  })

  it('averages uptime, picks the worst tone per day and counts downtime', () => {
    const summary = summariseAvailability([
      {
        probe_interval_seconds: 60,
        uptime: 1,
        days: [day('2026-12-01', 1, 0), day('2026-12-02', null, 0)],
      },
      {
        probe_interval_seconds: 60,
        uptime: 0.99,
        days: [day('2026-12-01', 0.98, 1320), day('2026-12-02', 1, 0)],
      },
    ])
    expect(summary.uptime).toBeCloseTo(0.995)
    expect(summary.days.map((d) => d.tone)).toEqual(['er', 'ok'])
    expect(summary.days[0].label).toBe('Down 22 min')
    expect(summary.caption).toBe('1 incident, 22 min')
  })

  it('weights deployment uptime by observed checks and falls back to the mean', () => {
    const history = (uptime: number, checks: number): Schemas.AvailabilityHistory => ({
      probe_interval_seconds: 60,
      uptime,
      days: [{ day: '2026-12-01', checks, failed: 0, down_seconds: 0, uptime }],
    })
    expect(summariseAvailability([history(1, 900), history(0.9, 100)]).uptime).toBeCloseTo(0.99)
    expect(summariseAvailability([history(1, 0), history(0.9, 0)]).uptime).toBeCloseTo(0.95)
  })

  it('handles no data', () => {
    const summary = summariseAvailability([])
    expect(summary).toEqual({ uptime: null, days: [], caption: 'No incident' })
    expect(uptimeLabel(null)).toBe('—')
    expect(uptimeLabel(0.9995)).toBe('99.95%')
  })
})
