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

export type ScaleStop = { value: number; label: string }

export const MAU_SCALE: ReadonlyArray<ScaleStop> = [
  { value: 0, label: '0' },
  { value: 250, label: '250' },
  { value: 500, label: '500' },
  { value: 1_000, label: '1k' },
  { value: 5_000, label: '5k' },
  { value: 10_000, label: '10k' },
  { value: 50_000, label: '50k' },
  { value: 250_000, label: '250k' },
  { value: 1_000_000, label: '1M' },
  { value: 5_000_000, label: '5M' },
  { value: 10_000_000, label: '10M' },
  { value: 10_000_001, label: '+10M' },
]

export const MAU_QUOTE_ABOVE = 10_000_000

export const scaleIndexOf = (mau: number) => {
  const at = MAU_SCALE.findIndex((stop) => mau <= stop.value)
  return at === -1 ? MAU_SCALE.length - 1 : at
}

export const scaleCaption = (mau: number) =>
  mau > MAU_QUOTE_ABOVE
    ? 'More than 10M users'
    : `Up to ${MAU_SCALE[scaleIndexOf(mau)].label} users`

type PlanTier = { name: string; basePrice: number; includedMau: number; overagePerMau: number }

export type Estimate = {
  custom: boolean
  base: number
  extraMau: number
  extraCost: number
  total: number
}

export const estimateCost = (tier: PlanTier, mau: number): Estimate => {
  if (!tier.basePrice || mau > MAU_QUOTE_ABOVE)
    return { custom: true, base: 0, extraMau: 0, extraCost: 0, total: 0 }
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

type RegionTier = { regions: ReadonlyArray<string> }

const restrictedKeys = (tiers: ReadonlyArray<RegionTier>) =>
  new Set(tiers.flatMap((t) => t.regions))

export const isRegionAvailable = (
  tier: RegionTier,
  tiers: ReadonlyArray<RegionTier>,
  region: string
) => !restrictedKeys(tiers).has(region) || tier.regions.includes(region)

export const effectiveRegion = <R extends { key: string }>(
  tier: RegionTier,
  tiers: ReadonlyArray<RegionTier>,
  regions: ReadonlyArray<R>,
  wanted: string
): R | undefined => {
  const open = regions.filter((r) => isRegionAvailable(tier, tiers, r.key))
  return open.find((r) => r.key === wanted) ?? open[0]
}
