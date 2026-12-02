import { useMemo, useSyncExternalStore } from 'react'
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
import { OPERATORS, TRAIL, trailEntry } from '@/data/platform/trail'
import { UPGRADES, upgradeAction } from '@/data/platform/upgrades'

/*
 * What the operator has changed since the page opened.
 *
 * Shared across the platform screens rather than kept in each one, so that
 * draining a cluster on its own page is still drained on the list, and the
 * trail shows what was just done. Nothing here outlives a reload.
 */

type Kind = Schemas.DeploymentKind
type Feature = Schemas.Feature
type Overrides = Record<string, Partial<Record<Feature, boolean>>>

interface PlatformState {
  dataplanes: Schemas.DataPlane[]
  organisations: Schemas.Organisation[]
  trail: Schemas.FleetAuditEntry[]
  upgrades: Schemas.DataplaneUpgradeActions[]
  releases: Record<Kind, Schemas.ReleaseInUse[]>
  defaults: Record<Feature, boolean>
  overrides: Overrides
}

let state: PlatformState = {
  dataplanes: DATAPLANES,
  organisations: ORGANISATIONS,
  trail: TRAIL,
  upgrades: UPGRADES,
  releases: RELEASES_IN_USE,
  defaults: DEFAULT_ENABLED,
  overrides: OVERRIDES,
}

const listeners = new Set<() => void>()

function update(change: (current: PlatformState) => Partial<PlatformState>) {
  state = { ...state, ...change(state) }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const usePlatform = () => useSyncExternalStore(subscribe, () => state)

/* ------------------------------------------------------------------ reads */

export function useDataplanes(): Schemas.DataPlane[] {
  const { dataplanes } = usePlatform()

  return useMemo(() => withFreshHeartbeats(dataplanes), [dataplanes])
}

export function useTenants(): Schemas.Tenant[] {
  const { organisations } = usePlatform()

  return useMemo(
    () =>
      organisations.map((organisation) => ({
        organisation,
        members: MEMBER_COUNTS[organisation.id] ?? 1,
        deployments: ESTATE.filter((entry) => entry.organisation.id === organisation.id).length,
      })),
    [organisations]
  )
}

export function useFeatureViews(): Schemas.FeatureView[] {
  const { defaults, overrides } = usePlatform()

  return useMemo(
    () =>
      FEATURES.map((key) => {
        const answers = Object.values(overrides).map((held) => held[key])

        return {
          key,
          description: FEATURE_DESCRIPTIONS[key],
          enabled_by_default: defaults[key],
          overrides_on: answers.filter((answer) => answer === true).length,
          overrides_off: answers.filter((answer) => answer === false).length,
        }
      }),
    [defaults, overrides]
  )
}

export function useTenantFeatureViews(organisationId: string): Schemas.TenantFeatureView[] {
  const { defaults, overrides } = usePlatform()

  return useMemo(
    () =>
      FEATURES.map((key) => {
        const override = overrides[organisationId]?.[key]

        return {
          key,
          description: FEATURE_DESCRIPTIONS[key],
          default: defaults[key],
          override: override ?? null,
          effective: override ?? defaults[key],
        }
      }),
    [defaults, overrides, organisationId]
  )
}

/* ------------------------------------------------------------------ trail */

const status = (before: string, after: string): Schemas.AuditChange => ({
  before: { status: before },
  after: { status: after },
})

/** The trail with one more line on top, signed by whoever is using the mockup. */
function record(
  trail: Schemas.FleetAuditEntry[],
  action: Schemas.FleetAuditAction,
  target: Schemas.FleetTarget,
  change?: Schemas.AuditChange
): Schemas.FleetAuditEntry[] {
  const entry = trailEntry({
    action,
    target,
    change,
    actor: { kind: 'operator', subject: OPERATORS.baptiste },
    recordedAgo: 0,
  })

  return [entry, ...trail]
}

/* ------------------------------------------------------------- data planes */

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

export function setService(dataplaneId: string, service: Schemas.ServiceIntent) {
  const before = state.dataplanes.find((plane) => plane.id === dataplaneId)
  if (!before) return

  const after = SERVICE_STATUS[service]

  update((current) => ({
    dataplanes: current.dataplanes.map((plane) =>
      plane.id === dataplaneId ? { ...plane, status: after } : plane
    ),
    trail: record(
      current.trail,
      SERVICE_ACTION[service],
      { kind: 'data_plane', id: dataplaneId },
      status(before.status, after)
    ),
  }))
}

export interface Issued {
  dataplaneId: string
  clientId: string
  clientSecret: string
}

const secretOf = (seed: string) => `hsk_${hexOf(seed, 32)}`

let reissues = 0

export function reissueCredential(dataplaneId: string): Issued | undefined {
  const plane = state.dataplanes.find((entry) => entry.id === dataplaneId)
  if (!plane) return undefined

  reissues += 1
  update((current) => ({
    trail: record(current.trail, 'dataplane.credential_reissued', {
      kind: 'data_plane',
      id: dataplaneId,
    }),
  }))

  return {
    dataplaneId,
    clientId: plane.herald?.client_id ?? herald(dataplaneId).client_id,
    clientSecret: secretOf(`${dataplaneId}:reissue:${reissues}`),
  }
}

let registrations = 0

export function registerDataplane(request: Schemas.CreateDataPlaneRequest): Issued {
  registrations += 1

  // The first segment is what the list shows, so it has to differ per plane.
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

  update((current) => ({
    dataplanes: [...current.dataplanes, plane],
    trail: record(current.trail, 'dataplane.registered', { kind: 'data_plane', id }),
  }))

  return { dataplaneId: id, clientId: herald(id).client_id, clientSecret: secretOf(`${id}:first`) }
}

export function removeDataplane(dataplaneId: string) {
  update((current) => ({
    dataplanes: current.dataplanes.filter((plane) => plane.id !== dataplaneId),
    trail: record(current.trail, 'dataplane.removed', { kind: 'data_plane', id: dataplaneId }),
  }))
}

/* ---------------------------------------------------------------- upgrades */

let upgradeRequests = 0

export function requestUpgrade(request: Schemas.UpgradeDataplanesRequest) {
  const targets =
    request.dataplane_ids === 'all'
      ? state.dataplanes.map((plane) => plane.id)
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

  update((current) => ({
    upgrades: [
      ...current.upgrades.map((held) =>
        targets.includes(held.dataplane_id)
          ? { ...held, actions: [requested(held.dataplane_id), ...held.actions] }
          : held
      ),
      ...targets
        .filter((id) => !current.upgrades.some((held) => held.dataplane_id === id))
        .map((id) => ({ dataplane_id: id, actions: [requested(id)] })),
    ],
  }))
}

/* ---------------------------------------------------------------- releases */

function mapRelease(
  kind: Kind,
  version: string,
  change: (release: Schemas.ReleaseInUse) => Schemas.ReleaseInUse
) {
  update((current) => ({
    releases: {
      ...current.releases,
      [kind]: current.releases[kind].map((release) =>
        release.id.version === version ? change(release) : release
      ),
    },
  }))
}

export function moveRelease(kind: Kind, version: string, next: Schemas.ReleaseStatus) {
  mapRelease(kind, version, (release) => ({
    ...release,
    status: next,
    updated_at: new Date().toISOString(),
  }))
}

export function widenRollout(kind: Kind, version: string) {
  mapRelease(kind, version, (release) => ({
    ...release,
    rollout: { percentage: 100, plans: null, pilot_organisations: [] },
    updated_at: new Date().toISOString(),
  }))
}

export function publishRelease(kind: Kind, request: Schemas.PublishReleaseRequest) {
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

  update((current) => ({
    releases: {
      ...current.releases,
      [kind]: [
        ...current.releases[kind].filter((held) => held.id.version !== request.version),
        release,
      ],
    },
  }))
}

/* ---------------------------------------------------------------- features */

export function setFeatureDefault(key: Feature, enabled: boolean) {
  const before = state.defaults[key]
  if (before === enabled) return

  update((current) => ({
    defaults: { ...current.defaults, [key]: enabled },
    trail: record(
      current.trail,
      'feature.default_changed',
      { kind: 'feature', key },
      { before: { enabled_by_default: before }, after: { enabled_by_default: enabled } }
    ),
  }))
}

export function setFeatureOverride(organisationId: string, key: Feature, enabled: boolean | null) {
  update((current) => {
    const { [key]: _dropped, ...kept } = current.overrides[organisationId] ?? {}
    const held = enabled === null ? kept : { ...kept, [key]: enabled }

    return { overrides: { ...current.overrides, [organisationId]: held } }
  })
}

/* ----------------------------------------------------------- organisations */

/** The refusal in the platform's own words, or nothing when the plan was moved. */
export function moveTenantPlan(organisationId: string, plan: Schemas.Plan): string | undefined {
  const organisation = state.organisations.find((entry) => entry.id === organisationId)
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

  update((current) => ({
    organisations: current.organisations.map((entry) =>
      entry.id === organisationId
        ? { ...entry, plan, limits, updated_at: new Date().toISOString() }
        : entry
    ),
  }))

  return undefined
}
