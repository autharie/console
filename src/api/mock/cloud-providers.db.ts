import type { Schemas } from '@/api/api.client'
import { PROVIDER_OFFERS } from '@/data/cluster'
import { CREDENTIALS } from '@/data/fixtures'

interface CloudProvidersDb {
  credentials: Schemas.CloudCredentialResponse[]
  offers: Schemas.ProviderOffers
}

export const cloudProvidersDb: CloudProvidersDb = {
  credentials: structuredClone(CREDENTIALS),
  offers: structuredClone(PROVIDER_OFFERS),
}
