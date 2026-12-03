import type { Schemas } from '@/api/api.client'

const OFFER_OF_TIER: Record<string, string> = {
  Starter: 'free',
  Business: 'standard',
  Enterprise: 'scale',
}

export const offerOfTier = (tierName: string) => OFFER_OF_TIER[tierName] ?? 'free'

export const tierCodeFor = (offer: string, tiers: ReadonlyArray<Schemas.TierResponse>) =>
  tiers.find((tier) => tier.offer === offer)?.code

export type DeploymentRequest = {
  orgId: string
  name: string
  version: string
  offer: string
  tier?: string
}

export const deploymentRequest = (
  orgId: string,
  draft: { name: string; tier: string },
  latest: string | null,
  tiers: ReadonlyArray<Schemas.TierResponse>
): DeploymentRequest | null => {
  const version = latest?.trim()
  if (!version) return null
  const offer = offerOfTier(draft.tier)
  return {
    orgId,
    name: draft.name,
    version,
    offer,
    tier: tierCodeFor(offer, tiers),
  }
}
