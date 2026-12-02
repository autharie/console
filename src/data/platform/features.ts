import type { Schemas } from '@/api/api.client'
import { ORG } from './organisations'

export const CUSTOMER_CLOUD: Schemas.Feature = 'customer_cloud'

/**
 * The flags this installation defines. The set is closed in the platform's
 * code -- the console cannot create or delete one -- and today it holds a
 * single flag, bring-your-own-cloud.
 */
export const FEATURE_DESCRIPTIONS: Record<Schemas.Feature, string> = {
  customer_cloud: "Deploy into the customer's own cloud account (bring your own cloud).",
}

export const FEATURES: Schemas.Feature[] = [CUSTOMER_CLOUD]

/** Off for everyone unless an organisation is given it. */
export const DEFAULT_ENABLED: Record<Schemas.Feature, boolean> = {
  customer_cloud: false,
}

/** The organisations that were given an answer of their own, and what it was. */
export const OVERRIDES: Record<string, Partial<Record<Schemas.Feature, boolean>>> = {
  [ORG.ferrislabs]: { customer_cloud: true },
  [ORG.lumen]: { customer_cloud: true },
  [ORG.northwind]: { customer_cloud: true },
  [ORG.pixel]: { customer_cloud: false },
}
