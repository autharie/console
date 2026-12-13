import type { Schemas } from '@/api/api.client'

import type { CatalogueOffer } from '../types'
import { toLimits } from './limits'

type StockedWire = Schemas.OfferView & {
  in_stock?: boolean
  locations?: Schemas.OfferLocation[]
}

export const toOffer = (wire: StockedWire): CatalogueOffer => ({
  code: wire.code,
  name: wire.name,
  description: wire.description ?? null,
  priceMinor: wire.price_minor,
  vatRateBp: wire.vat_rate_bp,
  priceIncludingTaxMinor: wire.price_including_tax_minor,
  unit: wire.unit,
  limits: toLimits(wire.limits),
  profile: wire.profile,
  availability: wire.availability,
  legacy: wire.legacy,
  subscriptions: wire.subscriptions ?? 0,
  inStock: wire.in_stock !== false,
  locations: wire.locations ?? [],
})

export const toOffers = (wire: ReadonlyArray<StockedWire>): CatalogueOffer[] => wire.map(toOffer)
