import { APPLICATIONS } from '@/domain/shared/data/applications'
import { DATA_PLANES } from '@/domain/shared/data/data-planes'
import { DEPLOYMENTS } from '@/domain/shared/data/deployments'
import { MEMBERS } from '@/domain/shared/data/members'
import { WEBHOOKS } from '@/domain/shared/data/webhooks'
import { fmt, NOW } from '@/lib/seeded'

import { AUDIT, LOGS, TRACES } from './data/signals'
import type { SnapshotHints, TicketContext } from './types'

const PENDING_INVITES = 1
const LATEST_VERSION = '0.9.2'
const CARD = 'Visa •••• 4242'

export const timestamp = (at: number): string => new Date(at).toISOString().slice(0, 16) + 'Z'

export const minutesAgo = (hours: number, minutes: number): number =>
  NOW.getTime() - (hours * 60 + minutes) * 60000

export const mask = (text: string): string =>
  text
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, (m) => `${m[0]}***@***`)
    .replace(/(\d+\.\d+\.\d+)\.\d+/g, '$1.x')
    .replace(/(token|secret|key)=\S+/gi, '$1=***')

function baseContext(orgName: string, ref?: string) {
  return {
    organisation: {
      id: 'org_7f3k29qa',
      name: orgName,
      plan: 'Business pilot',
      pilot_ends: '2027-01-31',
      seats: `${MEMBERS.length} of 5 (+${PENDING_INVITES} pending)`,
      requester: 'Nathael Bonnal, Owner',
    },
    console: { version: '2026.12.1', locale: 'en', opened_from: ref || 'support button' },
  }
}

export function snapshotDeployment(
  deploymentId: string,
  orgName: string,
  hints: SnapshotHints,
  at = NOW.getTime()
): TicketContext {
  const deployment = DEPLOYMENTS.find((d) => d.id === deploymentId) ?? DEPLOYMENTS[0]!
  const plane = DATA_PLANES.find((p) => p.name === deployment.dataPlane) ?? DATA_PLANES[0]!
  const failing = WEBHOOKS.filter((w) => w.status === 'er')
  const application = hints.app ? APPLICATIONS.find((a) => a.id === hints.app) : undefined
  const context: TicketContext = {
    ...baseContext(orgName, hints.ref),
    scope: 'deployment',
    taken_at: timestamp(at),
    deployment: {
      id: deployment.name,
      status: deployment.label,
      version: deployment.version,
      latest_version: LATEST_VERSION,
      offer: deployment.plan,
      region: deployment.region,
      realms: deployment.realms,
      mau: deployment.mau,
      mau_quota: deployment.maxMau,
      created: '2026-03-04',
      failure: deployment.failure ?? null,
    },
    data_plane: {
      id: plane.name,
      provider: plane.provider,
      operator_version: plane.version,
      status: plane.label,
      cpu_reserved: `${plane.cpu[0]} of ${plane.cpu[1]} vCPU`,
    },
    health: {
      uptime_90d: '99.98%',
      incidents_90d: '2, 14 min of downtime',
      last_backup: 'today 03:00, verified',
      next_maintenance: 'Sun Dec 6 03:00',
    },
    recent_changes: AUDIT.filter((a) => a.target.includes(deployment.name)).slice(0, 4),
    webhooks: {
      endpoints: WEBHOOKS.length,
      failing: failing.map((w) => ({ name: w.url, last_status: '410 Gone', since: 'Nov 30' })),
    },
  }
  if (application) {
    context.affected_application = {
      name: application.name,
      client_id: application.clientId,
      type: application.type,
    }
  }
  if (hints.logs !== false) {
    context.logs = LOGS.filter((l) => l.level !== 'info' || /failed|issued/.test(l.msg))
      .slice(0, 6)
      .map((l) => ({ ...l, msg: mask(l.msg) }))
    context.traces = TRACES.filter((t) => t.ms > 100)
  }
  return context
}

export function snapshotOrganisation(
  orgName: string,
  hints: SnapshotHints,
  at = NOW.getTime()
): TicketContext {
  return {
    ...baseContext(orgName, hints.ref),
    scope: 'organisation',
    taken_at: timestamp(at),
    deployments: DEPLOYMENTS.map((d) => ({
      id: d.name,
      status: d.label,
      version: d.version,
      region: d.region,
      offer: d.plan,
      mau: `${fmt(d.mau)} / ${fmt(d.maxMau)}`,
    })),
    billing: {
      state: 'pilot, free until Jan 31',
      card: CARD,
      estimate_after_pilot: '€439 per month',
    },
  }
}
