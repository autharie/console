import type { Schemas } from '@/api/api.client'
import { DEPLOYMENTS } from '@/data/fixtures'

interface DeploymentsDb {
  deployments: Schemas.Deployment[]
}

export const deploymentsDb: DeploymentsDb = {
  deployments: structuredClone(DEPLOYMENTS),
}
