import type { CatalogueOffer } from '@/domain/offers/types'

export type DeploymentRequest = {
  orgId: string
  name: string
  version: string
  offer: string
  tier: string
}

export const chosenOffer = (
  offers: ReadonlyArray<CatalogueOffer>,
  code: string
): CatalogueOffer | undefined => {
  const inStock = offers.filter((offer) => offer.inStock)
  return inStock.find((offer) => offer.code === code) ?? inStock[0]
}

export const deploymentRequest = (
  orgId: string,
  name: string,
  latest: string | null,
  offer: CatalogueOffer | undefined
): DeploymentRequest | null => {
  const version = latest?.trim()
  if (!version || !offer) return null
  return { orgId, name, version, offer: offer.profile, tier: offer.code }
}

export const sanitizeName = (value: string) => value.toLowerCase().replace(/[^a-z0-9-]/g, '')
