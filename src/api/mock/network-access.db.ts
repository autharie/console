import type { Schemas } from '@/api/api.client'
import { DEPLOYMENTS } from '@/data/fixtures'
import { networkAccessFor } from '@/data/observability/network-access'

interface NetworkAccessDb {
  byDeployment: Map<string, Schemas.NetworkAccess>
}

export const networkAccessDb: NetworkAccessDb = {
  byDeployment: new Map(
    DEPLOYMENTS.map((entry) => [entry.id, structuredClone(networkAccessFor(entry.id))] as const)
  ),
}
