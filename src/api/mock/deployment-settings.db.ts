import type { Schemas } from '@/api/api.client'
import { deploymentFor, releasesFor } from '@/data/deployment-extras/settings'
import { subscriptionFor } from '@/data/deployment-extras/tiers'
import type { InFlightUpgrade } from '@/domain/upgrades/progress'

export interface DeploymentSettingsDb {
  deployment: Schemas.Deployment
  subscription: Schemas.SubscriptionResponse
  releases: Schemas.ReleaseAvailability[]
  inFlight: InFlightUpgrade | null
}

const databases = new Map<string, DeploymentSettingsDb>()

export function deploymentSettingsDbFor(deploymentId: string): DeploymentSettingsDb {
  let db = databases.get(deploymentId)
  if (!db) {
    db = structuredClone({
      deployment: deploymentFor(deploymentId),
      subscription: subscriptionFor(deploymentId),
      releases: releasesFor(deploymentId),
      inFlight: null,
    })
    databases.set(deploymentId, db)
  }
  return db
}
