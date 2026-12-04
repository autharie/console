import type { Schemas } from '@/api/api.client'

export const POWER_POLL_MS = 3000
export const UPGRADE_POLL_MS = 10_000

const IN_TRANSITION: ReadonlyArray<Schemas.DeploymentStatus> = [
  'pending',
  'scheduling',
  'in_progress',
  'upgrading',
  'deleting',
]

export const isStopped = (status: Schemas.DeploymentStatus | undefined) => status === 'stopped'

export const isInTransition = (status: Schemas.DeploymentStatus | undefined) =>
  status !== undefined && IN_TRANSITION.includes(status)

export function detailPollMs(status: Schemas.DeploymentStatus | undefined): number | false {
  if (status === 'upgrading') return UPGRADE_POLL_MS
  return isInTransition(status) ? POWER_POLL_MS : false
}
