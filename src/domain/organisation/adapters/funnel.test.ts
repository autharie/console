import { describe, expect, it } from 'vitest'

import { noLimits } from '@/domain/offers/adapters/limits'
import type { CatalogueOffer } from '@/domain/offers/types'

import { deploymentRequest, sanitizeName } from './funnel'

const offer = (
  code: string,
  profile: CatalogueOffer['profile'],
  inStock = true
): CatalogueOffer => ({
  code,
  name: code,
  description: null,
  priceMinor: 0,
  vatRateBp: 2000,
  priceIncludingTaxMinor: 0,
  unit: 'per_deployment_month',
  limits: noLimits(),
  profile,
  availability: 'available',
  legacy: false,
  subscriptions: 0,
  inStock,
  locations: [],
})

describe('deployment request', () => {
  it('sends the chosen offer code as tier and its profile as offer, never a region', () => {
    const request = deploymentRequest('o1', 'acme-eu', '0.9.2', offer('pro-2026', 'standard'))
    expect(request).toEqual({
      orgId: 'o1',
      name: 'acme-eu',
      version: '0.9.2',
      offer: 'standard',
      tier: 'pro-2026',
    })
    expect(request && 'region' in request).toBe(false)
  })

  it('sends the starter profile as offer and the offer code as tier', () => {
    expect(deploymentRequest('o1', 'acme', '0.9.2', offer('starter-2026', 'starter'))).toEqual({
      orgId: 'o1',
      name: 'acme',
      version: '0.9.2',
      offer: 'starter',
      tier: 'starter-2026',
    })
  })

  it('spec-oplace-22 sends the provider and the region with the request', () => {
    const request = deploymentRequest('o1', 'acme', '0.9.2', offer('a', 'free'), {
      provider: 'scaleway',
      region: 'nl-ams',
    })
    expect(request).toMatchObject({ provider: 'scaleway', region: 'nl-ams' })
  })

  it('sends neither provider nor region unless both are named', () => {
    const request = deploymentRequest('o1', 'acme', '0.9.2', offer('a', 'free'), {
      region: 'nl-ams',
    })
    expect(request && 'region' in request).toBe(false)
    expect(request && 'provider' in request).toBe(false)
  })

  it('refuses to build a request without a loaded version', () => {
    expect(deploymentRequest('o1', 'x', null, offer('a', 'free'))).toBeNull()
    expect(deploymentRequest('o1', 'x', '  ', offer('a', 'free'))).toBeNull()
  })

  it('refuses to build a request without an offer', () => {
    expect(deploymentRequest('o1', 'x', '0.9.2', undefined)).toBeNull()
  })

  it('keeps lowercase letters, digits and dashes in a name', () => {
    expect(sanitizeName('Acme EU_2!')).toBe('acmeeu2')
  })
})
