import { describe, expect, it } from 'vitest'

import { offerAvailability } from '@/domain/offers/adapters/availability'
import { noLimits } from '@/domain/offers/adapters/limits'
import type { CatalogueOffer, OfferLocation } from '@/domain/offers/types'

import {
  NO_PICKS,
  chosenOffer,
  chosenProvider,
  chosenRegion,
  locationsOf,
  parseUsers,
  recommendedOffer,
  regionLabel,
  resolvePlacement,
} from './placement'

const scaleway = (region: string, in_stock = true): OfferLocation => ({
  provider: 'scaleway',
  region,
  in_stock,
})

const offer = (
  code: string,
  priceIncludingTaxMinor: number,
  users: number | null,
  patch: Partial<CatalogueOffer> = {}
): CatalogueOffer => ({
  code,
  name: code,
  description: null,
  priceMinor: priceIncludingTaxMinor,
  vatRateBp: 0,
  priceIncludingTaxMinor,
  unit: 'per_deployment_month',
  limits: { ...noLimits(), users },
  profile: 'free',
  availability: 'available',
  legacy: false,
  subscriptions: 0,
  inStock: true,
  locations: [scaleway('fr-par'), scaleway('nl-ams', false)],
  ...patch,
})

const catalogue = [
  offer('large', 9900, null),
  offer('small', 0, 1000),
  offer('medium', 4900, 10000),
]

const providers = [{ id: 'scaleway', name: 'Scaleway' }]

describe('number of users', () => {
  it('reads a positive integer, nothing, and refuses the rest', () => {
    expect(parseUsers('5000')).toEqual({ valid: true, count: 5000 })
    expect(parseUsers(' ')).toEqual({ valid: true, count: null })
    for (const bad of ['0', '-3', '1.5', 'abc']) expect(parseUsers(bad).valid).toBe(false)
  })
})

describe('offers by number of users', () => {
  it('spec-oplace-21 greys out an offer below the count with its cap', () => {
    expect(offerAvailability(catalogue[1], 5000)).toEqual({
      selectable: false,
      label: 'Up to 1000 users',
    })
    expect(offerAvailability(catalogue[1], 1000)).toEqual({ selectable: true })
    expect(offerAvailability(catalogue[0], 5000)).toEqual({ selectable: true })
  })

  it('says out of stock before the cap', () => {
    expect(offerAvailability(offer('x', 0, 10, { inStock: false }), 5000)).toEqual({
      selectable: false,
      label: 'Out of stock',
    })
  })

  it('spec-oplace-21 recommends the cheapest offer that covers the count', () => {
    expect(recommendedOffer(catalogue, 5000)?.code).toBe('medium')
    expect(recommendedOffer(catalogue, 50000)?.code).toBe('large')
    expect(recommendedOffer(catalogue, null)?.code).toBe('small')
  })

  it('spec-oplace-21 skips an out of stock offer when recommending', () => {
    const stocked = [offer('small', 0, null, { inStock: false }), offer('medium', 4900, null)]
    expect(recommendedOffer(stocked, null)?.code).toBe('medium')
    expect(recommendedOffer([stocked[0]], null)).toBeUndefined()
  })

  it('spec-oplace-21 keeps an explicit choice while it still qualifies', () => {
    expect(chosenOffer(catalogue, 'large', 5000)?.code).toBe('large')
    expect(chosenOffer(catalogue, 'small', 5000)?.code).toBe('medium')
    expect(chosenOffer(catalogue, 'small', 500)?.code).toBe('small')
    expect(chosenOffer([], 'a', null)).toBeUndefined()
  })
})

describe('provider and region', () => {
  it('preselects the only provider and keeps a choice among several', () => {
    expect(chosenProvider(providers, '')).toBe('scaleway')
    const two = [...providers, { id: 'other', name: 'Other' }]
    expect(chosenProvider(two, '')).toBeUndefined()
    expect(chosenProvider(two, 'other')).toBe('other')
  })

  it('spec-oplace-22 lists the locations of the chosen provider only', () => {
    const mixed = offer('a', 0, null, {
      locations: [scaleway('fr-par'), { provider: 'scaleway', region: 'nl-ams', in_stock: false }],
    })
    expect(locationsOf(mixed, 'scaleway').map((l) => l.region)).toEqual(['fr-par', 'nl-ams'])
    expect(locationsOf(mixed, 'other')).toEqual([])
    expect(locationsOf(undefined, 'scaleway')).toEqual([])
  })

  it('spec-oplace-22 preselects the first in-stock region and never an out of stock one', () => {
    const locations = [scaleway('fr-par', false), scaleway('nl-ams'), scaleway('pl-waw')]
    expect(chosenRegion(locations, '')).toBe('nl-ams')
    expect(chosenRegion(locations, 'pl-waw')).toBe('pl-waw')
    expect(chosenRegion(locations, 'fr-par')).toBe('nl-ams')
    expect(chosenRegion([scaleway('fr-par', false)], '')).toBeUndefined()
  })

  it('names the regions the console knows', () => {
    expect(regionLabel('fr-par')).toBe('Paris, France')
    expect(regionLabel('xx-yyy')).toBe('xx-yyy')
  })
})

describe('placement', () => {
  it('spec-oplace-22 is ready with an offer, a provider and an in-stock region', () => {
    const placement = resolvePlacement(catalogue, providers, { ...NO_PICKS, users: '5000' })
    expect(placement).toMatchObject({
      users: 5000,
      provider: 'scaleway',
      region: 'fr-par',
      ready: true,
    })
    expect(placement.offer?.code).toBe('medium')
    expect(placement.regions.map((l) => l.region)).toEqual(['fr-par', 'nl-ams'])
  })

  it('is not ready when every region is out of stock', () => {
    const full = [offer('a', 0, null, { locations: [scaleway('fr-par', false)] })]
    expect(resolvePlacement(full, providers, NO_PICKS).ready).toBe(false)
  })

  it('is not ready without a provider or with a wrong user count', () => {
    const two = [...providers, { id: 'other', name: 'Other' }]
    expect(resolvePlacement(catalogue, two, NO_PICKS).ready).toBe(false)
    expect(resolvePlacement(catalogue, providers, { ...NO_PICKS, users: '0' }).ready).toBe(false)
  })
})
