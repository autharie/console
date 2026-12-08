import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import {
  compareVersions,
  nextWindowLabel,
  windowFromView,
  nextRelease,
  notesLines,
  policyAfterToggle,
  policyFor,
  togglesOf,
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
    expect(windowFromView(chrono)).toEqual({
      day: 'sun',
      start: '03:00',
      minutes: 120,
      timezone: 'Europe/Paris',
    })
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
