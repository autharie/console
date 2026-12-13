import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { toOffer } from './offer'

const wire = (patch: Partial<Schemas.OfferView> = {}): Schemas.OfferView => ({
  code: 'pro',
  currency: 'EUR',
  legacy: false,
  limits: { users: 10 },
  name: 'Pro',
  price_minor: 4900,
  vat_rate_bp: 2000,
  price_including_tax_minor: 5880,
  monthly_price_including_tax_minor: 5880,
  profile: 'standard',
  availability: 'available',
  unit: 'per_deployment_month',
  ...patch,
})

describe('offer view model', () => {
  it('maps the wire shape and fills the gaps', () => {
    expect(toOffer(wire())).toEqual({
      code: 'pro',
      name: 'Pro',
      description: null,
      priceMinor: 4900,
      vatRateBp: 2000,
      priceIncludingTaxMinor: 5880,
      unit: 'per_deployment_month',
      limits: { deployments: null, users: 10, mcp_servers: null, policies: null, webhooks: null },
      profile: 'standard',
      availability: 'available',
      legacy: false,
      subscriptions: 0,
      inStock: true,
      locations: [],
    })
  })

  it('reads the locations of an offer, and none from an older API', () => {
    const locations = [{ provider: 'scaleway' as const, region: 'fr-par', in_stock: true }]
    expect(toOffer({ ...wire(), locations })).toMatchObject({ locations })
    expect(toOffer(wire()).locations).toEqual([])
  })

  it('treats a missing in_stock as in stock', () => {
    expect(toOffer(wire())).toMatchObject({ inStock: true })
  })

  it('reads in_stock from the organisation catalogue', () => {
    expect(toOffer({ ...wire(), in_stock: false })).toMatchObject({ inStock: false })
    expect(toOffer({ ...wire(), in_stock: true })).toMatchObject({ inStock: true })
  })

  it('ignores data_plane_ids and valid from an older API', () => {
    const old = { ...wire(), data_plane_ids: ['plane-1'], valid: false }
    const offer = toOffer(old)
    expect(offer).not.toHaveProperty('dataPlaneIds')
    expect(offer).not.toHaveProperty('valid')
  })

  it('keeps description and subscriptions when present', () => {
    expect(toOffer(wire({ description: 'For teams', subscriptions: 3 }))).toMatchObject({
      description: 'For teams',
      subscriptions: 3,
    })
  })
})
