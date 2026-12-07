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
      limits: { deployments: null, users: 10, mcp_servers: null, policies: null, webhooks: null },
      profile: 'standard',
      availability: 'available',
      legacy: false,
      subscriptions: 0,
    })
  })

  it('keeps description and subscriptions when present', () => {
    expect(toOffer(wire({ description: 'For teams', subscriptions: 3 }))).toMatchObject({
      description: 'For teams',
      subscriptions: 3,
    })
  })
})
