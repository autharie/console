import { describe, expect, it } from 'vitest'

import { durationText, percentText, toDowntimeRows } from './uptime'

describe('percentText', () => {
  it('shows a dash when nothing was observed', () => {
    expect(percentText({ covers_full_window: false })).toBe('—')
    expect(percentText({ covers_full_window: true, uptime_percent: null })).toBe('—')
  })
  it('rounds to two decimals', () => {
    expect(percentText({ covers_full_window: true, uptime_percent: 99.98765 })).toBe('99.99%')
    expect(percentText({ covers_full_window: true, uptime_percent: 100 })).toBe('100.00%')
    expect(percentText({ covers_full_window: true, uptime_percent: 0 })).toBe('0.00%')
  })
})

describe('durationText', () => {
  it('formats seconds, minutes, hours and days', () => {
    expect(durationText(45)).toBe('45s')
    expect(durationText(300)).toBe('5m')
    expect(durationText(3 * 3600 + 5 * 60)).toBe('3h 5m')
    expect(durationText(2 * 86400 + 4 * 3600)).toBe('2d 4h')
    expect(durationText(0)).toBe('0s')
  })
})

describe('toDowntimeRows', () => {
  const now = new Date('2026-01-10T12:00:00Z')
  it('lists newest first and reads an open interval as ongoing', () => {
    const rows = toDowntimeRows(
      [
        {
          started_at: '2026-01-01T10:00:00Z',
          ended_at: '2026-01-01T10:05:00Z',
          duration_seconds: 300,
        },
        { started_at: '2026-01-10T11:30:00Z', ended_at: null, duration_seconds: null },
      ],
      now
    )
    expect(rows).toEqual([
      { start: 'Jan 10 11:30', end: 'ongoing', duration: '30m' },
      { start: 'Jan 1 10:00', end: 'Jan 1 10:05', duration: '5m' },
    ])
  })
  it('falls back to end minus start when duration is missing', () => {
    const rows = toDowntimeRows(
      [{ started_at: '2026-01-01T10:00:00Z', ended_at: '2026-01-01T11:00:00Z' }],
      now
    )
    expect(rows[0].duration).toBe('1h 0m')
  })
})
