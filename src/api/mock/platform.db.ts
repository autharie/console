import type { Schemas } from '@/api/api.client'
import { DATAPLANES, herald, withFreshHeartbeats } from '@/data/platform/dataplanes'
import { ESTATE } from '@/data/platform/estate'
import {
  DEFAULT_ENABLED,
  FEATURES,
  FEATURE_DESCRIPTIONS,
  OVERRIDES,
} from '@/data/platform/features'
import { hexOf } from '@/data/platform/helpers'
import { MEMBER_COUNTS, ORGANISATIONS, PLAN_LIMITS } from '@/data/platform/organisations'
import { RELEASES_IN_USE } from '@/data/platform/releases'
import { SIGNALS } from '@/data/platform/signals'
import { OPERATORS, TRAIL, trailEntry } from '@/data/platform/trail'
import { UPGRADES, upgradeAction } from '@/data/platform/upgrades'

type Kind = Schemas.DeploymentKind
type Feature = Schemas.Feature

interface PlatformDb {
  dataplanes: Schemas.DataPlane[]
  organisations: Schemas.Organisation[]
  trail: Schemas.FleetAuditEntry[]
  upgrades: Schemas.DataplaneUpgradeActions[]
  releases: Record<Kind, Schemas.ReleaseInUse[]>
  defaults: Record<Feature, boolean>
  overrides: Record<string, Partial<Record<Feature, boolean>>>
}

export interface Issued {
  dataplaneId: string
  clientId: string
  clientSecret: string
}

export const platformDb: PlatformDb = {
  dataplanes: structuredClone(DATAPLANES),
  organisations: structuredClone(ORGANISATIONS),
  trail: structuredClone(TRAIL),
  upgrades: structuredClone(UPGRADES),
  releases: structuredClone(RELEASES_IN_USE),
  defaults: structuredClone(DEFAULT_ENABLED),
  overrides: structuredClone(OVERRIDES),
}

export const readDataplanes = () => withFreshHeartbeats(platformDb.dataplanes)

export const readSignals = () => SIGNALS

export const readEstate = () => ESTATE

export const readTenants = (): Schemas.Tenant[] =>
  platformDb.organisations.map((organisation) => ({
    organisation,
    members: MEMBER_COUNTS[organisation.id] ?? 1,
    deployments: ESTATE.filter((entry) => entry.organisation.id === organisation.id).length,
  }))

export const readFeatureViews = (): Schemas.FeatureView[] =>
  FEATURES.map((key) => {
    const answers = Object.values(platformDb.overrides).map((held) => held[key])

    return {
      key,
      description: FEATURE_DESCRIPTIONS[key],
      enabled_by_default: platformDb.defaults[key],
      overrides_on: answers.filter((answer) => answer === true).length,
      overrides_off: answers.filter((answer) => answer === false).length,
    }
  })

export const readTenantFeatureViews = (organisationId: string): Schemas.TenantFeatureView[] =>
  FEATURES.map((key) => {
    const override = platformDb.overrides[organisationId]?.[key]

    return {
      key,
      description: FEATURE_DESCRIPTIONS[key],
      default: platformDb.defaults[key],
      override: override ?? null,
      effective: override ?? platformDb.defaults[key],
    }
  })

const status = (before: string, after: string): Schemas.AuditChange => ({
  before: { status: before },
  after: { status: after },
})

function record(
  action: Schemas.FleetAuditAction,
  target: Schemas.FleetTarget,
  change?: Schemas.AuditChange
) {
  const entry = trailEntry({
    action,
    target,
    change,
    actor: { kind: 'operator', subject: OPERATORS.baptiste },
    recordedAgo: 0,
  })

  platformDb.trail = [entry, ...platformDb.trail]
}

const SERVICE_STATUS: Record<Schemas.ServiceIntent, Schemas.DataPlaneStatus> = {
  draining: 'draining',
  disabled: 'disabled',
  in_service: 'active',
}

const SERVICE_ACTION: Record<Schemas.ServiceIntent, Schemas.FleetAuditAction> = {
  draining: 'dataplane.drained',
  disabled: 'dataplane.disabled',
  in_service: 'dataplane.returned_to_service',
}

export function applyService(dataplaneId: string, service: Schemas.ServiceIntent) {
  const before = platformDb.dataplanes.find((plane) => plane.id === dataplaneId)
  if (!before) return

  const after = SERVICE_STATUS[service]

  platformDb.dataplanes = platformDb.dataplanes.map((plane) =>
    plane.id === dataplaneId ? { ...plane, status: after } : plane
  )
  record(
    SERVICE_ACTION[service],
    { kind: 'data_plane', id: dataplaneId },
    status(before.status, after)
  )
}

const secretOf = (seed: string) => `hsk_${hexOf(seed, 32)}`

let reissues = 0

export function applyReissue(dataplaneId: string): Issued | undefined {
  const plane = platformDb.dataplanes.find((entry) => entry.id === dataplaneId)
  if (!plane) return undefined

  reissues += 1
  record('dataplane.credential_reissued', { kind: 'data_plane', id: dataplaneId })

  return {
    dataplaneId,
    clientId: plane.herald?.client_id ?? herald(dataplaneId).client_id,
    clientSecret: secretOf(`${dataplaneId}:reissue:${reissues}`),
  }
}

let registrations = 0

export function applyRegister(request: Schemas.CreateDataPlaneRequest): Issued {
  registrations += 1

  const id = `${(0xb4d00000 + registrations).toString(16)}-5e1a-4c07-9b3d-${hexOf(`plane:${registrations}`, 12)}`

  const plane: Schemas.DataPlane = {
    id,
    region: request.region,
    status: 'provisioning',
    allocation:
      request.mode === 'dedicated' && request.organisation_id
        ? { dedicated: { organisation_id: request.organisation_id } }
        : 'shared',
    capacity: request.capacity,
    created_at: new Date().toISOString(),
    last_seen_at: null,
    operator_version: null,
    herald: herald(id),
  }

  platformDb.dataplanes = [...platformDb.dataplanes, plane]
  record('dataplane.registered', { kind: 'data_plane', id })

  return { dataplaneId: id, clientId: herald(id).client_id, clientSecret: secretOf(`${id}:first`) }
}

export function applyRemove(dataplaneId: string) {
  platformDb.dataplanes = platformDb.dataplanes.filter((plane) => plane.id !== dataplaneId)
  record('dataplane.removed', { kind: 'data_plane', id: dataplaneId })
}

let upgradeRequests = 0

export function applyUpgrade(request: Schemas.UpgradeDataplanesRequest) {
  const targets =
    request.dataplane_ids === 'all'
      ? platformDb.dataplanes.map((plane) => plane.id)
      : request.dataplane_ids

  const requested = (dataplaneId: string) => {
    upgradeRequests += 1

    return upgradeAction({
      id: `act_${hexOf(`upgrade:${upgradeRequests}`, 8)}`,
      dataplaneId,
      targetVersion: request.target_version,
      status: 'Pending',
      createdAgo: 0,
    })
  }

  const current = platformDb.upgrades

  platformDb.upgrades = [
    ...current.map((held) =>
      targets.includes(held.dataplane_id)
        ? { ...held, actions: [requested(held.dataplane_id), ...held.actions] }
        : held
    ),
    ...targets
      .filter((id) => !current.some((held) => held.dataplane_id === id))
      .map((id) => ({ dataplane_id: id, actions: [requested(id)] })),
  ]
}

function mapRelease(
  kind: Kind,
  version: string,
  change: (release: Schemas.ReleaseInUse) => Schemas.ReleaseInUse
) {
  platformDb.releases = {
    ...platformDb.releases,
    [kind]: platformDb.releases[kind].map((release) =>
      release.id.version === version ? change(release) : release
    ),
  }
}

export function applyMoveRelease(kind: Kind, version: string, next: Schemas.ReleaseStatus) {
  mapRelease(kind, version, (release) => ({
    ...release,
    status: next,
    updated_at: new Date().toISOString(),
  }))
}

export function applyWidenRollout(kind: Kind, version: string) {
  mapRelease(kind, version, (release) => ({
    ...release,
    rollout: { percentage: 100, plans: null, pilot_organisations: [] },
    updated_at: new Date().toISOString(),
  }))
}

export function applyPublishRelease(kind: Kind, request: Schemas.PublishReleaseRequest) {
  const now = new Date().toISOString()

  const release: Schemas.ReleaseInUse = {
    id: { kind, version: request.version },
    status: 'upcoming',
    risk: request.risk,
    notes: request.notes ?? '',
    rollout: { percentage: 0, pilot_organisations: [] },
    steps_through: request.steps_through ?? [],
    minimum_operator_version: request.minimum_operator_version,
    created_at: now,
    updated_at: now,
    deployments: 0,
  }

  platformDb.releases = {
    ...platformDb.releases,
    [kind]: [
      ...platformDb.releases[kind].filter((held) => held.id.version !== request.version),
      release,
    ],
  }
}

export function applyFeatureDefault(key: Feature, enabled: boolean) {
  const before = platformDb.defaults[key]
  if (before === enabled) return

  platformDb.defaults = { ...platformDb.defaults, [key]: enabled }
  record(
    'feature.default_changed',
    { kind: 'feature', key },
    { before: { enabled_by_default: before }, after: { enabled_by_default: enabled } }
  )
}

export function applyFeatureOverride(
  organisationId: string,
  key: Feature,
  enabled: boolean | null
) {
  const { [key]: _dropped, ...kept } = platformDb.overrides[organisationId] ?? {}
  const held = enabled === null ? kept : { ...kept, [key]: enabled }

  platformDb.overrides = { ...platformDb.overrides, [organisationId]: held }
}

export function applyTenantPlan(organisationId: string, plan: Schemas.Plan): string | undefined {
  const organisation = platformDb.organisations.find((entry) => entry.id === organisationId)
  if (!organisation) return 'No such organisation.'

  const limits = PLAN_LIMITS[plan]
  const deployments = ESTATE.filter((entry) => entry.organisation.id === organisationId).length
  const members = MEMBER_COUNTS[organisationId] ?? 1

  if (deployments > limits.max_instances) {
    return `${organisation.name} runs ${deployments} deployments and ${plan} allows ${limits.max_instances}. Delete some first.`
  }

  if (members > limits.max_users) {
    return `${organisation.name} has ${members} members and ${plan} allows ${limits.max_users}. Remove some first.`
  }

  platformDb.organisations = platformDb.organisations.map((entry) =>
    entry.id === organisationId
      ? { ...entry, plan, limits, updated_at: new Date().toISOString() }
      : entry
  )

  return undefined
}
