import type { Schemas } from '@/api/api.client'
import { DEPLOYMENTS, OFFERS, RELEASES } from '@/data/fixtures'

interface DeploymentsDb {
  deployments: Schemas.Deployment[]
  offers: Schemas.OfferAvailability[]
  releases: Schemas.Release[]
}

export const deploymentsDb: DeploymentsDb = {
  deployments: structuredClone(DEPLOYMENTS),
  offers: structuredClone(OFFERS),
  releases: structuredClone(RELEASES),
}
