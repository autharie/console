import type { Schemas } from '@/api/api.client'

const LAUNCH_OFFER = 'free'

export type DeploymentRequest = {
  orgId: string
  name: string
  version: string
  offer: string
  tier?: string
}

export const deploymentRequest = (
  orgId: string,
  name: string,
  latest: string | null,
  tiers: ReadonlyArray<Schemas.TierResponse>
): DeploymentRequest | null => {
  const version = latest?.trim()
  if (!version) return null
  return {
    orgId,
    name,
    version,
    offer: LAUNCH_OFFER,
    tier: tiers.find((tier) => tier.offer === LAUNCH_OFFER)?.code,
  }
}

export const sanitizeName = (value: string) => value.toLowerCase().replace(/[^a-z0-9-]/g, '')
