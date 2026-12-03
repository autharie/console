import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { deploymentRequest, offerOfTier } from './funnel'

const tier = (code: string, offer: Schemas.Offer) => ({ code, offer }) as Schemas.TierResponse

describe('funnel request', () => {
  it('maps the mockup tier names to API offers', () => {
    expect(offerOfTier('Starter')).toBe('free')
    expect(offerOfTier('Business')).toBe('standard')
    expect(offerOfTier('Enterprise')).toBe('scale')
    expect(offerOfTier('???')).toBe('free')
  })

  it('sends version, offer and tier code and never a region', () => {
    const request = deploymentRequest('o1', { name: 'acme-eu', tier: 'Business' }, '0.9.2', [
      tier('free-1', 'free'),
      tier('std-1', 'standard'),
    ])
    expect(request).toEqual({
      orgId: 'o1',
      name: 'acme-eu',
      version: '0.9.2',
      offer: 'standard',
      tier: 'std-1',
    })
    expect(request && 'region' in request).toBe(false)
  })

  it('has no tier code when the tiers are not loaded', () => {
    expect(deploymentRequest('o1', { name: 'x', tier: 'Starter' }, '0.9.2', [])).toMatchObject({
      version: '0.9.2',
      tier: undefined,
    })
  })

  it('refuses to build a request without a loaded version', () => {
    expect(deploymentRequest('o1', { name: 'x', tier: 'Starter' }, null, [])).toBeNull()
    expect(deploymentRequest('o1', { name: 'x', tier: 'Starter' }, '  ', [])).toBeNull()
  })
})
