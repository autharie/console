import type { Schemas } from '@/api/api.client'

export const LIMIT_KEYS = ['deployments', 'users', 'mcp_servers', 'policies', 'webhooks'] as const

export type LimitKey = (typeof LIMIT_KEYS)[number]

export type Limits = Record<LimitKey, number | null>

export type Availability = Schemas.OfferVisibility

export type PriceBasis = Schemas.PriceBasis

export type BillingUnit = Schemas.BillingUnit

export type CatalogueOffer = {
  code: string
  name: string
  description: string | null
  /** The monthly price as the operator entered it, on `priceBasis`. */
  priceMinor: number
  priceBasis: PriceBasis
  /** What the customer pays each month, tax included. */
  priceIncludingTaxMinor: number
  unit: BillingUnit
  limits: Limits
  profile: Schemas.Offer
  availability: Availability
  legacy: boolean
  subscriptions: number
}
