import type { Schemas } from '@/api/api.client'

export const LIMIT_KEYS = ['deployments', 'users', 'mcp_servers', 'policies', 'webhooks'] as const

export type LimitKey = (typeof LIMIT_KEYS)[number]

export type Limits = Record<LimitKey, number | null>

export type Availability = Schemas.OfferVisibility

export type BillingUnit = Schemas.BillingUnit

export type CatalogueOffer = {
  code: string
  name: string
  description: string | null
  /** The monthly price excluding tax. */
  priceMinor: number
  /** The VAT rate of the offer, in basis points (2000 is 20 %). */
  vatRateBp: number
  /** What the customer pays each month, tax included. */
  priceIncludingTaxMinor: number
  unit: BillingUnit
  /** The shared data planes its deployments run on. */
  dataPlaneIds: string[]
  /** False while it names no data plane: customers never see it. */
  valid: boolean
  limits: Limits
  profile: Schemas.Offer
  availability: Availability
  legacy: boolean
  subscriptions: number
}
