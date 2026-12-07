import type { Schemas } from '@/api/api.client'

export const LIMIT_KEYS = ['deployments', 'users', 'mcp_servers', 'policies', 'webhooks'] as const

export type LimitKey = (typeof LIMIT_KEYS)[number]

export type Limits = Record<LimitKey, number | null>

export type Availability = Schemas.OfferVisibility

export type CatalogueOffer = {
  code: string
  name: string
  description: string | null
  priceMinor: number
  limits: Limits
  profile: Schemas.Offer
  availability: Availability
  legacy: boolean
  subscriptions: number
}
