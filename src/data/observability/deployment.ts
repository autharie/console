import type { Schemas } from '@/api/api.client'
import { DEPLOYMENTS } from '@/data/fixtures'

/** The deployment the route names, or the first one when it names none we know. */
export function deploymentFor(deploymentId: string | undefined): Schemas.Deployment {
  return DEPLOYMENTS.find((entry) => entry.id === deploymentId) ?? DEPLOYMENTS[0]
}
