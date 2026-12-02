import type { Schemas } from '@/api/api.client'
import { FEATURED_DEPLOYMENT_ID } from '@/data/ids'
import { DAY, ago } from './clock'

export const TIERS: Schemas.TierResponse[] = [
  {
    code: 'free',
    name: 'Free',
    currency: 'EUR',
    engines: ['ferriskey'],
    features: [],
    hostings: ['shared'],
    monthly_price: 0,
    offer: 'free',
  },
  {
    code: 'starter',
    name: 'Starter',
    currency: 'EUR',
    engines: ['ferriskey', 'keycloak'],
    features: ['mfa', 'branding'],
    hostings: ['shared'],
    monthly_price: 9900,
    offer: 'sandbox',
  },
  {
    code: 'business',
    name: 'Business',
    currency: 'EUR',
    engines: ['ferriskey', 'keycloak'],
    features: ['mfa', 'sso_connectors', 'branding', 'custom_domain'],
    hostings: ['shared'],
    monthly_price: 22500,
    offer: 'standard',
  },
  {
    code: 'scale',
    name: 'Scale',
    currency: 'EUR',
    engines: ['ferriskey', 'keycloak'],
    features: [
      'mfa',
      'sso_connectors',
      'branding',
      'custom_domain',
      'analytics',
      'directory_federation',
    ],
    hostings: ['shared'],
    monthly_price: 49000,
    offer: 'scale',
  },
  {
    code: 'private',
    name: 'Private',
    currency: 'EUR',
    engines: ['ferriskey'],
    features: [
      'mfa',
      'sso_connectors',
      'branding',
      'custom_domain',
      'analytics',
      'directory_federation',
      'compliance',
      'delegated_admin',
    ],
    hostings: ['customer_cloud'],
    monthly_price: 129000,
    offer: 'private',
  },
]

const TIER_OF: Record<string, { code: string; sinceDays: number }> = {
  [FEATURED_DEPLOYMENT_ID]: { code: 'business', sinceDays: 9 },
  dep_auth_staging: { code: 'starter', sinceDays: 0 },
  dep_legacy_sso: { code: 'scale', sinceDays: 41 },
  dep_sandbox_test: { code: 'free', sinceDays: 2 },
}

export const tierByCode = (code: string): Schemas.TierResponse =>
  TIERS.find((tier) => tier.code === code) ?? TIERS[0]

export function subscriptionOf(
  tier: Schemas.TierResponse,
  startsAt: string
): Schemas.SubscriptionResponse {
  return {
    tier: tier.code,
    offer: tier.offer,
    monthly_price: tier.monthly_price,
    features: tier.features,
    starts_at: startsAt,
  }
}

export function subscriptionFor(deploymentId: string): Schemas.SubscriptionResponse {
  const { code, sinceDays } = TIER_OF[deploymentId] ?? TIER_OF[FEATURED_DEPLOYMENT_ID]
  return subscriptionOf(tierByCode(code), ago(sinceDays * DAY))
}
