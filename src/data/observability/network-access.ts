import type { Schemas } from '@/api/api.client'
import { FEATURED_DEPLOYMENT_ID } from '@/data/ids'

/** The production deployment is locked to the office and the CI runners; the others are open. */
export function networkAccessFor(deploymentId: string): Schemas.NetworkAccess {
  if (deploymentId !== FEATURED_DEPLOYMENT_ID) return { kind: 'open' }

  return {
    kind: 'restricted',
    allowed: ['203.0.113.0/24', '198.51.100.17/32', '2001:db8:4e00::/40'],
  }
}
