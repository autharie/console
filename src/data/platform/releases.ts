import type { Schemas } from '@/api/api.client'
import { DAY, ago } from './helpers'
import { ESTATE } from './estate'
import { ORG } from './organisations'

type Kind = Schemas.DeploymentKind

const EVERYONE: Schemas.Rollout = { percentage: 100, pilot_organisations: [] }
const NOBODY: Schemas.Rollout = { percentage: 0, pilot_organisations: [] }

function release(
  kind: Kind,
  version: string,
  entry: {
    status: Schemas.ReleaseStatus
    risk: Schemas.BreakingRisk
    notes: string
    ageDays: number
    rollout?: Schemas.Rollout
    stepsThrough?: string[]
    minimumOperator?: string
  }
): Schemas.Release {
  return {
    id: { kind, version },
    status: entry.status,
    risk: entry.risk,
    notes: entry.notes,
    rollout: entry.rollout ?? (entry.status === 'upcoming' ? NOBODY : EVERYONE),
    steps_through: entry.stepsThrough ?? [],
    minimum_operator_version: entry.minimumOperator,
    created_at: ago(entry.ageDays * DAY),
    updated_at: ago(Math.max(0, entry.ageDays - 3) * DAY),
  }
}

const FERRISKEY: Schemas.Release[] = [
  release('ferriskey', '0.10.1', {
    status: 'upcoming',
    risk: 'config',
    notes: 'Fixes the token exchange for clients created before 0.10.0.',
    ageDays: 1,
  }),
  release('ferriskey', '0.10.0', {
    status: 'available',
    risk: 'config',
    notes: 'Realm branding moves into the deployment settings.',
    ageDays: 9,
    stepsThrough: ['0.9.3'],
    minimumOperator: '0.1.2',
    rollout: {
      percentage: 25,
      plans: ['Business', 'Enterprise'],
      pilot_organisations: [ORG.lumen],
    },
  }),
  release('ferriskey', '0.9.3', {
    status: 'available',
    risk: 'none',
    notes: 'Fixes and a faster token endpoint.',
    ageDays: 2,
  }),
  release('ferriskey', '0.9.2', {
    status: 'available',
    risk: 'none',
    notes: 'Session cleanup no longer holds a lock on the sessions table.',
    ageDays: 17,
  }),
  release('ferriskey', '0.9.1', {
    status: 'deprecated',
    risk: 'none',
    notes: 'Superseded by 0.9.2: the session cleanup could stall on large realms.',
    ageDays: 31,
  }),
  release('ferriskey', '0.9.0', {
    status: 'withdrawn',
    risk: 'breaking',
    notes: 'Migration 0042 locked the users table for minutes on realms above 200k users.',
    ageDays: 46,
  }),
  release('ferriskey', '0.8.7', {
    status: 'deprecated',
    risk: 'none',
    notes: 'Last patch of the 0.8 line.',
    ageDays: 83,
  }),
  release('ferriskey', '0.8.6', {
    status: 'withdrawn',
    risk: 'config',
    notes: 'Shipped with the wrong default for refresh token rotation.',
    ageDays: 97,
  }),
]

const KEYCLOAK: Schemas.Release[] = [
  release('keycloak', '26.3.0', {
    status: 'upcoming',
    risk: 'breaking',
    notes: 'Drops the legacy admin console and the v1 account console.',
    ageDays: 4,
    stepsThrough: ['26.2.1'],
  }),
  release('keycloak', '26.2.1', {
    status: 'available',
    risk: 'none',
    notes: 'Security fixes for the 26.2 line.',
    ageDays: 12,
  }),
  release('keycloak', '26.2.0', {
    status: 'deprecated',
    risk: 'config',
    notes: 'Superseded by 26.2.1.',
    ageDays: 38,
    stepsThrough: ['26.1.4'],
  }),
  release('keycloak', '26.1.4', {
    status: 'available',
    risk: 'none',
    notes: 'Fixes an LDAP sync regression introduced in 26.1.3.',
    ageDays: 52,
  }),
  release('keycloak', '26.1.3', {
    status: 'deprecated',
    risk: 'none',
    notes: 'Superseded by 26.1.4.',
    ageDays: 70,
  }),
  release('keycloak', '26.0.7', {
    status: 'deprecated',
    risk: 'none',
    notes: 'Last patch of the 26.0 line. No further fixes are planned.',
    ageDays: 118,
  }),
  release('keycloak', '26.0.5', {
    status: 'withdrawn',
    risk: 'breaking',
    notes: 'Realm export corrupted custom authentication flows.',
    ageDays: 141,
  }),
]

/** How many live deployments run each version: the catalogue and the estate agree. */
const running = (kind: Kind, version: string) =>
  ESTATE.filter(
    ({ deployment }) =>
      !deployment.deleted_at && deployment.kind === kind && deployment.version === version
  ).length

const inUse = (releases: Schemas.Release[]): Schemas.ReleaseInUse[] =>
  releases.map((entry) => ({ ...entry, deployments: running(entry.id.kind, entry.id.version) }))

export const RELEASES_IN_USE: Record<Kind, Schemas.ReleaseInUse[]> = {
  ferriskey: inUse(FERRISKEY),
  keycloak: inUse(KEYCLOAK),
}
