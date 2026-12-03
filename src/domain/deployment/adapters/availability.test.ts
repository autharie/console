import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { minutesText, noteOf, statusOf, summaryOf, toUptimeDays } from './availability'

const day = (
  d: string,
  uptime: number | null,
  down = 0,
  failed = 0
): Schemas.DailyAvailability => ({
  day: d,
  checks: 100,
  failed,
  down_seconds: down,
  uptime,
})

describe('availability', () => {
  it('maps uptime to a status', () => {
    expect(statusOf(null)).toBe('na')
    expect(statusOf(undefined)).toBe('na')
    expect(statusOf(1)).toBe('ok')
    expect(statusOf(0.995)).toBe('wa')
    expect(statusOf(0.9)).toBe('er')
  })

  it('rebuilds the note', () => {
    expect(noteOf(day('2026-12-01', null))).toBe('No data')
    expect(noteOf(day('2026-12-01', 1))).toBe('Operational')
    expect(noteOf(day('2026-12-01', 0.99, 840, 3))).toBe('Down 14 min')
    expect(minutesText(60)).toBe('1 min')
    expect(minutesText(7500)).toBe('2 h 05 min')
  })

  it('fills the strip to the requested length with no-data days', () => {
    const history = {
      days: [day('2026-12-02', 1), day('2026-12-03', 0.9, 600, 2)],
      probe_interval_seconds: 60,
      uptime: 0.95,
    }
    const days = toUptimeDays(history, Date.parse('2026-12-03T12:00:00Z'), 4)
    expect(days.map((d) => d.status)).toEqual(['na', 'na', 'ok', 'er'])
    expect(days[3]).toMatchObject({ date: 'Dec 3', note: 'Down 10 min' })
  })

  it('summarises the history', () => {
    const summary = summaryOf({
      days: [day('2026-12-02', 1), day('2026-12-03', 0.9, 600, 2)],
      probe_interval_seconds: 60,
      uptime: 0.9998,
    })
    expect(summary).toEqual([
      { label: 'Uptime, 90 days', value: '99.98%' },
      { label: 'Days with incidents', value: '1' },
      { label: 'Total downtime', value: '10 min' },
    ])
    expect(summaryOf({ days: [], probe_interval_seconds: 60 })[0]?.value).toBe('—')
  })
})
