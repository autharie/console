import type { Schemas } from '@/api/api.client'
import { FEATURED_DEPLOYMENT_ID } from '@/data/ids'
import { DAY, HOUR, ago } from './clock'
import { subscriptionFor } from './tiers'

export interface BrandingFixture {
  tier: string
  open: boolean
  state: Schemas.IamSettingsState
}

export function brandingFor(deploymentId: string): BrandingFixture {
  const tier = subscriptionFor(deploymentId)
  const open = tier.features.includes('branding')

  if (!open) return { tier: tier.tier, open, state: {} }

  switch (deploymentId) {
    case FEATURED_DEPLOYMENT_ID:
      return {
        tier: tier.tier,
        open,
        state: {
          branding: {
            colors: {
              primary: '#0f766e',
              primary_text: '#ffffff',
              links: '#0f766e',
              page_background: '#0b1220',
              widget_background: '#ffffff',
              text: '#1e293b',
              error: '#dc2626',
            },
            radius: 8,
          },
          request: {
            action_id: 'act_brand_0001',
            created_at: ago(2 * DAY),
            status: { Published: { at: ago(2 * DAY - 20_000) } },
          },
        },
      }
    case 'dep_legacy_sso':
      return {
        tier: tier.tier,
        open,
        state: {
          branding: { colors: { primary: '#b45309', links: '#b45309' }, radius: 2 },
          request: {
            action_id: 'act_brand_0007',
            created_at: ago(5 * HOUR),
            status: { Failed: { at: ago(5 * HOUR - 40_000), reason: 'PublishFailed' } },
          },
        },
      }
    default:
      return { tier: tier.tier, open, state: {} }
  }
}
