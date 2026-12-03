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

type PlanTier = { name: string; basePrice: number; includedMau: number; overagePerMau: number }

export type Estimate = {
  custom: boolean
  base: number
  extraMau: number
  extraCost: number
  total: number
}

export const estimateCost = (tier: PlanTier, mau: number): Estimate => {
  if (!tier.basePrice) return { custom: true, base: 0, extraMau: 0, extraCost: 0, total: 0 }
  const extraMau = Math.max(0, mau - tier.includedMau)
  const extraCost = extraMau * tier.overagePerMau
  return {
    custom: false,
    base: tier.basePrice,
    extraMau,
    extraCost,
    total: tier.basePrice + extraCost,
  }
}
