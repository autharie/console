import type { Schemas } from '@/api/api.client'
import { deploymentTone } from '@/domain/shared/adapters/deployment'
import type { StatusCode } from '@/domain/shared/types'
import { formatStamp } from './format'
import { offerDisplayName } from './offer'
import { durationText } from './uptime'

export type DeploymentDetail = {
  id: string
  name: string
  status: StatusCode
  label: string
  failure: string | null
  organisationId: string
  organisation: string
  dataPlaneId: string | null
  dataPlane: string
  region: string
  offer: string
  version: string
  kind: string
  environment: string
  hosting: string
  namespace: string
  created: string
  deployed: string
  cpu: string
  memory: string
  storage: string
  replicas: string
  databaseInstances: string
  autoUpgrade: string
  maintenance: string
  network: string
  logShipping: string
  lastRestore: string
  restoredFrom: string
}

const KINDS: Record<Schemas.DeploymentKind, string> = {
  ferriskey: 'FerrisKey',
  keycloak: 'Keycloak',
}

const AUTO_UPGRADES: Record<Schemas.AutoUpgradePolicy, string> = {
  manual: 'Manual only',
  patch: 'Patch releases',
  patch_and_minor: 'Patch and minor releases',
}

const capitalise = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)

const stamp = (iso: string | null | undefined) => (iso ? `${formatStamp(iso)} UTC` : '—')

export function hostingText(distribution: Schemas.Distribution): string {
  if (distribution === 'shared') return 'Autharie cloud'
  if (distribution === 'self_hosted') return 'Self-hosted'
  const { profile } = distribution.customer_cloud
  const nodes =
    profile.min_nodes === profile.max_nodes
      ? `${profile.min_nodes}`
      : `${profile.min_nodes}–${profile.max_nodes}`
  return `Customer cloud · ${profile.node_type} × ${nodes}`
}

export function maintenanceText(window: Schemas.MaintenanceWindow | null | undefined): string {
  if (!window) return 'None'
  return `${window.day} ${window.start} for ${durationText(window.duration * 60)} (${window.timezone})`
}

export function networkText(access: Schemas.NetworkAccess): string {
  if (access.kind === 'open') return 'Open to everyone'
  return `Restricted to ${access.allowed.join(', ')}`
}

export function restoreText(
  at: string | null | undefined,
  seconds: number | null | undefined
): string {
  if (!at) return 'Never drilled'
  return seconds == null ? stamp(at) : `${stamp(at)} · restored in ${durationText(seconds)}`
}

const gib = (mib: number) => `${Math.round((mib / 1024) * 100) / 100} GiB`

type Lookups = { planeName: (id: string | null | undefined) => string }

export function toDeploymentDetail(
  row: Schemas.EstateDeployment,
  lookups: Lookups
): DeploymentDetail | null {
  const { deployment } = row
  const tone = deploymentTone(deployment.status)
  if (!tone) return null
  return {
    id: deployment.id,
    name: deployment.name,
    status: tone.status,
    label: tone.label,
    failure: deployment.status === 'failed' ? (deployment.failure_reason ?? null) : null,
    organisationId: row.organisation.id,
    organisation: row.organisation.name,
    dataPlaneId: deployment.dataplane_id ?? null,
    dataPlane: lookups.planeName(deployment.dataplane_id),
    region: row.region || '—',
    offer: offerDisplayName(deployment.offer),
    version: deployment.version,
    kind: KINDS[deployment.kind],
    environment: capitalise(deployment.environment),
    hosting: hostingText(deployment.distribution),
    namespace: deployment.namespace,
    created: stamp(deployment.created_at),
    deployed: stamp(deployment.deployed_at),
    cpu: `${deployment.resources.cpu_millis / 1000} vCPU`,
    memory: gib(deployment.resources.memory_mib),
    storage: `${deployment.resources.storage_gib} GiB`,
    replicas: String(deployment.topology.replicas),
    databaseInstances: String(deployment.topology.database_instances),
    autoUpgrade: AUTO_UPGRADES[deployment.auto_upgrade],
    maintenance: maintenanceText(deployment.maintenance_window),
    network: networkText(deployment.network_access),
    logShipping: deployment.log_shipping_enabled ? 'On' : 'Off',
    lastRestore: restoreText(
      deployment.last_verified_restore_at,
      deployment.last_restore_drill_seconds
    ),
    restoredFrom: deployment.restored_from ?? '—',
  }
}
