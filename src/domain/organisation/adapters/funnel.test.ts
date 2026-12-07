import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { deploymentRequest, sanitizeName } from './funnel'

const tier = (code: string, offer: Schemas.Offer) => ({ code, offer }) as Schemas.TierResponse

describe('deployment request', () => {
  it('always asks for the free offer and never sends a region', () => {
    const request = deploymentRequest('o1', 'acme-eu', '0.9.2', [
      tier('std-1', 'standard'),
      tier('free-1', 'free'),
    ])
    expect(request).toEqual({
      orgId: 'o1',
      name: 'acme-eu',
      version: '0.9.2',
      offer: 'free',
      tier: 'free-1',
    })
    expect(request && 'region' in request).toBe(false)
  })

  it('has no tier code when the tiers are not loaded', () => {
    expect(deploymentRequest('o1', 'x', '0.9.2', [])).toMatchObject({
      offer: 'free',
      tier: undefined,
    })
  })

  it('refuses to build a request without a loaded version', () => {
    expect(deploymentRequest('o1', 'x', null, [])).toBeNull()
    expect(deploymentRequest('o1', 'x', '  ', [])).toBeNull()
  })

  it('keeps lowercase letters, digits and dashes in a name', () => {
    expect(sanitizeName('Acme EU_2!')).toBe('acmeeu2')
  })
})
