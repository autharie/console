import { describe, expect, it } from 'vitest'

import {
  audienceLabel,
  canOfferToEveryone,
  isGlobal,
  nextStatuses,
  stillServing,
  toKind,
  toStatus,
} from './status'

const rollout = (percentage: number, plans: string[] | null = null, pilots = 0) =>
  ({
    percentage,
    plans,
    pilot_organisations: Array.from({ length: pilots }, (_, i) => `org-${i}`),
  }) as never

describe('nextStatuses', () => {
  it('only goes forward', () => {
    expect(nextStatuses('upcoming')).toEqual(['available', 'deprecated', 'withdrawn'])
    expect(nextStatuses('available')).toEqual(['deprecated', 'withdrawn'])
    expect(nextStatuses('deprecated')).toEqual(['withdrawn'])
    expect(nextStatuses('withdrawn')).toEqual([])
  })
})

describe('audienceLabel', () => {
  it('words the rollout', () => {
    expect(audienceLabel(rollout(100))).toBe('Everyone')
    expect(audienceLabel(rollout(0))).toBe('Nobody yet')
    expect(audienceLabel(rollout(25, ['pro'], 2))).toBe('25% of the estate on pro, plus 2 pilots')
    expect(audienceLabel(rollout(0, null, 1))).toBe('0% of the estate, plus 1 pilot')
    expect(audienceLabel(rollout(100, ['pro']))).toBe('100% of the estate on pro')
  })

  it('knows when it is global', () => {
    expect(isGlobal(rollout(100))).toBe(true)
    expect(isGlobal(rollout(100, ['pro']))).toBe(false)
    expect(isGlobal(rollout(50))).toBe(false)
  })
})

describe('offer to everyone', () => {
  it('only for available, non-global', () => {
    expect(canOfferToEveryone({ status: 'available', global: false })).toBe(true)
    expect(canOfferToEveryone({ status: 'available', global: true })).toBe(false)
    expect(canOfferToEveryone({ status: 'upcoming', global: false })).toBe(false)
    expect(canOfferToEveryone({ status: 'deprecated', global: false })).toBe(false)
  })
})

describe('stillServing', () => {
  it('flags withdrawn with deployments', () => {
    expect(stillServing('withdrawn', 2)).toBe(true)
    expect(stillServing('withdrawn', 0)).toBe(false)
    expect(stillServing('available', 2)).toBe(false)
  })
})

describe('parsers', () => {
  it('narrows kinds and statuses', () => {
    expect(toKind('keycloak')).toBe('keycloak')
    expect(toKind('x')).toBeUndefined()
    expect(toKind(undefined)).toBeUndefined()
    expect(toStatus('withdrawn')).toBe('withdrawn')
    expect(toStatus('gone')).toBeUndefined()
  })
})
