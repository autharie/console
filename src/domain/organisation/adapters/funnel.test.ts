import { describe, expect, it } from 'vitest'

import { noLimits } from '@/domain/offers/adapters/limits'
import type { CatalogueOffer } from '@/domain/offers/types'

import { chosenOffer, deploymentRequest, sanitizeName } from './funnel'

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

describe('chosen offer', () => {
  const offers = [offer('a', 'free'), offer('b', 'standard')]

  it('is the one picked', () => {
    expect(chosenOffer(offers, 'b')?.code).toBe('b')
  })

  it('falls back to the first, and to nothing when there is none', () => {
    expect(chosenOffer(offers, '')?.code).toBe('a')
    expect(chosenOffer(offers, 'gone')?.code).toBe('a')
    expect(chosenOffer([], 'a')).toBeUndefined()
  })

  it('spec-oplace-12 never picks an out of stock offer, even the one asked for', () => {
    const mixed = [offer('a', 'free', false), offer('b', 'standard'), offer('c', 'launch')]
    expect(chosenOffer(mixed, 'a')?.code).toBe('b')
    expect(chosenOffer(mixed, '')?.code).toBe('b')
    expect(chosenOffer(mixed, 'c')?.code).toBe('c')
  })

  it('spec-oplace-12 picks nothing when every offer is out of stock', () => {
    expect(chosenOffer([offer('a', 'free', false)], 'a')).toBeUndefined()
  })
})
