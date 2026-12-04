import type { Schemas } from '@/api/api.client'
import type { TagTone } from '@/components/mockup'

export const STATUS_LABELS: Record<Schemas.ReleaseStatus, string> = {
  upcoming: 'Planned',
  available: 'Available',
  deprecated: 'Deprecated',
  withdrawn: 'Withdrawn',
}

export const STATUS_TONES: Record<Schemas.ReleaseStatus, TagTone | undefined> = {
  upcoming: undefined,
  available: 'ok',
  deprecated: 'wa',
  withdrawn: 'er',
}

export const RISK_LABELS: Record<Schemas.BreakingRisk, string> = {
  none: 'Drop in',
  config: 'Config may need attention',
  breaking: 'Breaking',
}

export const RISK_TONES: Record<Schemas.BreakingRisk, TagTone | undefined> = {
  none: undefined,
  config: 'wa',
  breaking: 'er',
}

const ORDER: Schemas.ReleaseStatus[] = ['upcoming', 'available', 'deprecated', 'withdrawn']

export const nextStatuses = (current: Schemas.ReleaseStatus): Schemas.ReleaseStatus[] =>
  ORDER.slice(ORDER.indexOf(current) + 1)

export const isGlobal = (rollout: Schemas.Rollout): boolean =>
  rollout.percentage === 100 && !rollout.plans

export const audienceLabel = (rollout: Schemas.Rollout): string => {
  const pilots = rollout.pilot_organisations.length
  if (isGlobal(rollout)) return 'Everyone'
  if (rollout.percentage === 0 && pilots === 0) return 'Nobody yet'
  const plans = rollout.plans ? ` on ${rollout.plans.join(', ')}` : ''
  const suffix = pilots > 0 ? `, plus ${pilots} pilot${pilots > 1 ? 's' : ''}` : ''
  return `${rollout.percentage}% of the estate${plans}${suffix}`
}

export const canOfferToEveryone = (release: {
  status: Schemas.ReleaseStatus
  global: boolean
}): boolean => release.status === 'available' && !release.global

export const stillServing = (status: Schemas.ReleaseStatus, deployments: number): boolean =>
  status === 'withdrawn' && deployments > 0

export const RELEASE_KINDS: ReadonlyArray<Schemas.DeploymentKind> = ['ferriskey', 'keycloak']

export const KIND_LABELS: Record<Schemas.DeploymentKind, string> = {
  ferriskey: 'FerrisKey',
  keycloak: 'Keycloak',
}

export const toKind = (value: string | undefined): Schemas.DeploymentKind | undefined =>
  RELEASE_KINDS.find((kind) => kind === value)

export const toStatus = (value: string | undefined): Schemas.ReleaseStatus | undefined =>
  ORDER.find((status) => status === value)
