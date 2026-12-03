import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import {
  compareVersions,
  endOf,
  nextWindowLabel,
  windowFromView,
  nextRelease,
  notesLines,
  policyAfterToggle,
  policyFor,
  togglesOf,
  windowOptions,
  windowRequest,
  windowSelect,
} from './upgrade'

const release = (
  version: string,
  eligible: boolean,
  risk: Schemas.BreakingRisk = 'none',
  notes = ''
): Schemas.ReleaseAvailability =>
  ({
    id: { kind: 'ferriskey', version },
    eligible,
    risk,
    notes,
  }) as Schemas.ReleaseAvailability

const window = { day: 'sun', start: '03:00', duration: 120, timezone: 'Europe/Paris' }

describe('upgrade policy', () => {
  it('splits and joins the policy', () => {
    expect(togglesOf('manual')).toEqual({ auto: false, minor: false })
    expect(togglesOf('patch')).toEqual({ auto: true, minor: false })
    expect(togglesOf('patch_and_minor')).toEqual({ auto: true, minor: true })
    expect(policyFor({ auto: false, minor: true })).toBe('manual')
    expect(policyFor({ auto: true, minor: false })).toBe('patch')
    expect(policyFor({ auto: true, minor: true })).toBe('patch_and_minor')
  })

  it('applies toggles', () => {
    expect(policyAfterToggle('patch_and_minor', 'auto', false)).toBe('manual')
    expect(policyAfterToggle('manual', 'auto', true)).toBe('patch')
    expect(policyAfterToggle('patch', 'minor', true)).toBe('patch_and_minor')
    expect(policyAfterToggle('patch_and_minor', 'minor', false)).toBe('patch')
    expect(policyAfterToggle('manual', 'minor', true)).toBe('manual')
  })
})

describe('maintenance window', () => {
  it('maps the select values to a request', () => {
    expect(windowRequest('sun-03', null)).toEqual({
      day: 'sun',
      start: '03:00',
      minutes: 120,
      timezone: 'Europe/Paris',
    })
    expect(windowRequest('sat-02', null)).toEqual({
      day: 'sat',
      start: '02:00',
      minutes: 120,
      timezone: 'Europe/Paris',
    })
    expect(windowRequest('daily-04', null)).toBeNull()
  })

  it('keeps an existing custom window as it is', () => {
    const custom = { day: 'mon', start: '04:30', duration: 60, timezone: 'UTC' }
    expect(windowSelect(custom)).toBe('mon-04')
    expect(windowRequest('mon-04', custom)).toEqual({
      day: 'mon',
      start: '04:30',
      minutes: 60,
      timezone: 'UTC',
    })
    expect(windowOptions(custom).map((o) => o.value)).toEqual(['sun-03', 'sat-02', 'mon-04'])
    expect(windowOptions(window).map((o) => o.value)).toEqual(['sun-03', 'sat-02'])
  })

  it('computes the end of a window across midnight', () => {
    expect(endOf('03:00', 120)).toBe('05:00')
    expect(endOf('23:30', 120)).toBe('01:30')
  })
})

describe('releases', () => {
  it('compares versions numerically', () => {
    expect(compareVersions('26.0.10', '26.0.9')).toBe(1)
    expect(compareVersions('0.9.2', '0.9.2')).toBe(0)
    expect(compareVersions('1.0', '1.0.1')).toBe(-1)
  })

  it('picks the newest eligible release ahead of the current one', () => {
    const next = nextRelease(
      [
        release('26.0.9', true),
        release('26.0.10', true, 'config', '- fix a\n* fix b\n\n'),
        release('26.1.0', false),
        release('25.9.0', true),
      ],
      '26.0.1'
    )
    expect(next).toEqual({ version: '26.0.10', risk: 'config', notes: ['fix a', 'fix b'] })
  })

  it('answers null when nothing is ahead', () => {
    expect(nextRelease([release('26.0.1', true)], '26.0.1')).toBeNull()
    expect(nextRelease([], '1.0.0')).toBeNull()
  })

  it('splits notes by line', () => {
    expect(notesLines('one\n\n- two')).toEqual(['one', 'two'])
  })
})

describe('real API shapes', () => {
  const chrono = { day: 'Sun', start: '03:00:00', duration: 120, timezone: 'Europe/Paris' }

  it('normalises the weekday and the time on read', () => {
    expect(windowSelect(chrono)).toBe('sun-03')
    expect(windowFromView(chrono)).toEqual({
      day: 'sun',
      start: '03:00',
      minutes: 120,
      timezone: 'Europe/Paris',
    })
    expect(windowRequest('sun-03', chrono)).toMatchObject({ day: 'sun', start: '03:00' })
    expect(windowOptions(chrono).map((o) => o.value)).toEqual(['sun-03', 'sat-02'])
    const other = { ...chrono, day: 'Wed', start: '04:30:00' }
    expect(windowOptions(other).at(-1)).toEqual({ value: 'wed-04', label: 'Wednesday 04:30–06:30' })
  })

  it('orders pre-releases before their release', () => {
    expect(compareVersions('1.2.0-rc1', '1.2.0')).toBe(-1)
    expect(compareVersions('1.2.0', '1.2.0-rc1')).toBe(1)
    expect(compareVersions('1.2.0-rc1', '1.2.0-rc2')).toBe(-1)
    expect(compareVersions('1.2.0-rc.2', '1.2.0-rc.10')).toBe(-1)
    expect(compareVersions('1.2.0-rc1', '1.1.9')).toBe(1)
    expect(nextRelease([release('1.2.0-rc1', true)], '1.2.0')).toBeNull()
  })

  it('names the next window in its own zone', () => {
    const win = { day: 'Sun', start: '03:00:00', duration: 120, timezone: 'Europe/Paris' }
    expect(nextWindowLabel(win, new Date('2026-12-06T01:00:00Z'))).toBe('Sun Dec 6 03:00')
    expect(nextWindowLabel(win, new Date('2026-12-06T03:00:00Z'))).toBe('Sun Dec 13 03:00')
    expect(nextWindowLabel(win, new Date('2026-12-05T23:30:00Z'))).toBe('Sun Dec 6 03:00')
    expect(nextWindowLabel(null, new Date())).toBe('no window set')
  })
})
