import type { CatalogueOffer } from '@/domain/offers/types'

export type DeploymentRequest = {
  orgId: string
  name: string
  version: string
  offer: string
  tier: string
  provider?: string
  region?: string
}

export const deploymentRequest = (
  orgId: string,
  name: string,
  latest: string | null,
  offer: CatalogueOffer | undefined,
  placement: { provider?: string; region?: string } = {}
): DeploymentRequest | null => {
  const version = latest?.trim()
  if (!version || !offer) return null
  const { provider, region } = placement
  return {
    orgId,
    name,
    version,
    offer: offer.profile,
    tier: offer.code,
    ...(provider && region ? { provider, region } : {}),
  }
}

export const sanitizeName = (value: string) => value.toLowerCase().replace(/[^a-z0-9-]/g, '')
