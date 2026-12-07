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
  data_plane_ids: ['plane-1'],
  valid: true,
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
      dataPlaneIds: ['plane-1'],
      valid: true,
      limits: { deployments: null, users: 10, mcp_servers: null, policies: null, webhooks: null },
      profile: 'standard',
      availability: 'available',
      legacy: false,
      subscriptions: 0,
    })
  })

  it('reads an offer from an API that does not send data planes yet', () => {
    const old = wire() as Partial<Schemas.OfferView>
    delete old.data_plane_ids
    delete old.valid

    expect(toOffer(old as Schemas.OfferView)).toMatchObject({ dataPlaneIds: [], valid: true })
  })

  it('keeps description and subscriptions when present', () => {
    expect(toOffer(wire({ description: 'For teams', subscriptions: 3 }))).toMatchObject({
      description: 'For teams',
      subscriptions: 3,
    })
  })
})
