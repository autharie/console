import type { Schemas } from '@/api/api.client'
import type { DataPlane } from '@/domain/shared/types'

const tenth = (value: number) => Math.round(value * 10) / 10

export function ownerName(
  allocation: Schemas.DataPlaneAllocation | undefined,
  fallback: string,
  orgNames: ReadonlyMap<string, string>
): string {
  if (!allocation || allocation === 'shared') return fallback
  const organisationId =
    'dedicated' in allocation
      ? allocation.dedicated.organisation_id
      : 'exclusive' in allocation
        ? allocation.exclusive.organisation_id
        : allocation.customer.organisation_id
  return orgNames.get(organisationId) ?? fallback
}

export function refinePlane(
  plane: DataPlane,
  allocation: Schemas.DataPlaneAllocation | undefined,
  rows: ReadonlyArray<Schemas.EstateDeployment>,
  orgNames: ReadonlyMap<string, string>
): DataPlane {
  const placed = rows.filter(
    (row) => row.deployment.dataplane_id === plane.id && row.deployment.status !== 'deleted'
  )
  const sum = (pick: (resources: Schemas.DeploymentResources) => number) =>
    placed.reduce((total, row) => total + pick(row.deployment.resources), 0)
  return {
    ...plane,
    deployments: placed.length,
    cpu: [tenth(sum((r) => r.cpu_millis) / 1000), plane.cpu[1]],
    memory: [tenth(sum((r) => r.memory_mib) / 1024), plane.memory[1]],
    storage: [sum((r) => r.storage_gib), plane.storage[1]],
    owner: ownerName(allocation, plane.owner, orgNames),
  }
}

export const canRemovePlane = (status: Schemas.DataPlaneStatus): boolean =>
  status === 'disabled' || status === 'failed'
