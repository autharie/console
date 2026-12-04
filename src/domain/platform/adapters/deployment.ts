import type { Schemas } from '@/api/api.client'
import { deploymentTone } from '@/domain/shared/adapters/deployment'
import type { PlacedDeployment, PlatformDeployment } from '../types'
import { offerDisplayName } from './offer'

type Lookups = {
  planeName: (id: string | null | undefined) => string
  planOf: (organisationId: string) => string
}

export function toPlatformDeployment(
  row: Schemas.EstateDeployment,
  lookups: Lookups
): PlatformDeployment | null {
  const { deployment } = row
  const tone = deploymentTone(deployment.status)
  if (!tone) return null
  return {
    id: deployment.id,
    name: deployment.name,
    organisationId: row.organisation.id,
    organisation: row.organisation.name,
    dataPlane: lookups.planeName(deployment.dataplane_id),
    offer: deployment.offer
      ? offerDisplayName(deployment.offer)
      : lookups.planOf(row.organisation.id),
    status: tone.status,
    label: tone.label,
    lastArchive: '—',
    version: deployment.version,
  }
}

export const toPlatformDeployments = (
  rows: ReadonlyArray<Schemas.EstateDeployment>,
  lookups: Lookups
): PlatformDeployment[] => rows.flatMap((row) => toPlatformDeployment(row, lookups) ?? [])

const gib = (mib: number) => `${mib / 1024} GiB`

export function toPlacedDeployment(
  deployment: Schemas.Deployment,
  organisation: string
): PlacedDeployment | null {
  const tone = deploymentTone(deployment.status)
  if (!tone) return null
  const failed = deployment.status === 'failed'
  return {
    id: deployment.id,
    name: deployment.name,
    organisation,
    cpu: failed ? '—' : String(deployment.resources.cpu_millis / 1000),
    memory: failed ? '—' : gib(deployment.resources.memory_mib),
    status: tone.status,
    label: tone.label,
  }
}

export const toPlaced = (row: Schemas.EstateDeployment): PlacedDeployment | null =>
  toPlacedDeployment(row.deployment, row.organisation.name)

export const toPlacedDeployments = (
  deployments: ReadonlyArray<Schemas.Deployment>,
  organisationName: (organisationId: string) => string
): PlacedDeployment[] =>
  deployments.flatMap(
    (deployment) =>
      toPlacedDeployment(deployment, organisationName(deployment.organisation_id) || '—') ?? []
  )

export const placedOn = (
  rows: ReadonlyArray<Schemas.EstateDeployment>,
  dataPlaneId: string
): PlacedDeployment[] =>
  rows
    .filter((row) => row.deployment.dataplane_id === dataPlaneId)
    .flatMap((row) => toPlaced(row) ?? [])

const versionParts = (version: string) =>
  version.split('.').map((part) => Number.parseInt(part, 10) || 0)

const compareVersionsDesc = (a: string, b: string): number => {
  const left = versionParts(a)
  const right = versionParts(b)
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    const diff = (right[i] ?? 0) - (left[i] ?? 0)
    if (diff !== 0) return diff
  }
  return 0
}

export function toFleetVersions(rows: ReadonlyArray<PlatformDeployment>) {
  const counts = new Map<string, number>()
  rows.forEach((row) => counts.set(row.version, (counts.get(row.version) ?? 0) + 1))
  return [...counts]
    .map(([version, deployments]) => ({ version, deployments }))
    .sort((a, b) => compareVersionsDesc(a.version, b.version))
}

export const fleetCounts = (rows: ReadonlyArray<PlatformDeployment>) => ({
  total: rows.length,
  running: rows.filter((row) => row.status === 'ok').length,
  upgrading: rows.filter((row) => row.label === 'Upgrading').length,
  failed: rows.filter((row) => row.status === 'er').length,
})
