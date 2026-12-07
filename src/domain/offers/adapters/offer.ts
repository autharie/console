import type { Schemas } from '@/api/api.client'

import type { CatalogueOffer } from '../types'
import { toLimits } from './limits'

export const toOffer = (wire: Schemas.OfferView): CatalogueOffer => ({
  code: wire.code,
  name: wire.name,
  description: wire.description ?? null,
  priceMinor: wire.price_minor,
  vatRateBp: wire.vat_rate_bp,
  priceIncludingTaxMinor: wire.price_including_tax_minor,
  unit: wire.unit,
  dataPlaneIds: wire.data_plane_ids,
  valid: wire.valid,
  limits: toLimits(wire.limits),
  profile: wire.profile,
  availability: wire.availability,
  legacy: wire.legacy,
  subscriptions: wire.subscriptions ?? 0,
})

export const toOffers = (wire: ReadonlyArray<Schemas.OfferView>): CatalogueOffer[] =>
  wire.map(toOffer)
