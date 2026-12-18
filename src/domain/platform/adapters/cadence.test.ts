import { describe, expect, it } from 'vitest'

import { canSaveCadence, pendingText, toCadenceView } from './cadence'

describe('toCadenceView', () => {
  it('reads the cadence in force with no pending switch', () => {
    expect(toCadenceView({ current: 'hourly' })).toEqual({ current: 'hourly', next: null })
    expect(toCadenceView({ current: 'hourly', next: null }).next).toBeNull()
  })

  it('keeps the pending switch and the period it applies from', () => {
    expect(
      toCadenceView({ current: 'hourly', next: { cadence: 'monthly', from: '2027-01' } })
    ).toEqual({ current: 'hourly', next: { cadence: 'monthly', from: '2027-01' } })
  })
})

describe('pendingText', () => {
  it('names the switch and the day it applies from', () => {
    expect(pendingText({ cadence: 'hourly', from: '2027-01' })).toBe(
      'Switches to hourly on 1 January 2027'
    )
  })
})

describe('canSaveCadence', () => {
  it('saves a cadence other than the one in force', () => {
    expect(canSaveCadence({ current: 'hourly', next: null }, 'monthly')).toBe(true)
  })

  it('refuses the cadence in force when nothing is pending', () => {
    expect(canSaveCadence({ current: 'hourly', next: null }, 'hourly')).toBe(false)
  })

  it('allows setting the cadence in force back to drop a pending switch', () => {
    const view = { current: 'hourly', next: { cadence: 'monthly', from: '2027-01' } } as const
    expect(canSaveCadence(view, 'hourly')).toBe(true)
    expect(canSaveCadence(view, 'monthly')).toBe(false)
  })
})
