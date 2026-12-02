import type { Schemas } from '@/api/api.client'
import { OWNER_ID } from '@/data/ids'
import { DAY, HOUR, MINUTE, ago } from './helpers'
import { PLANE } from './dataplanes'

export const OPERATORS = {
  baptiste: OWNER_ID,
  amelie: 'usr_amelie',
  karim: 'usr_karim',
  lea: 'usr_lea',
} as const

const operator = (subject: string): Schemas.FleetActor => ({ kind: 'operator', subject })
const plane = (id: string): Schemas.FleetTarget => ({ kind: 'data_plane', id })
const status = (before: string, after: string): Schemas.AuditChange => ({
  before: { status: before },
  after: { status: after },
})

let sequence = 0

export function trailEntry(
  entry: Pick<Schemas.FleetAuditEntry, 'action' | 'actor' | 'target' | 'change'> & {
    recordedAgo: number
  }
): Schemas.FleetAuditEntry {
  sequence += 1

  return {
    id: `fa_${String(sequence).padStart(4, '0')}`,
    action: entry.action,
    actor: entry.actor,
    target: entry.target,
    change: entry.change,
    recorded_at: ago(entry.recordedAgo),
  }
}

/** Newest first. Amsterdam's re-issued credential is the freshest thing in it. */
export const TRAIL: Schemas.FleetAuditEntry[] = [
  trailEntry({
    action: 'dataplane.credential_reissued',
    actor: operator(OPERATORS.amelie),
    target: plane(PLANE.amsterdam),
    recordedAgo: 41 * MINUTE,
  }),
  trailEntry({
    action: 'dataplane.returned_to_service',
    actor: operator(OPERATORS.baptiste),
    target: plane(PLANE.frankfurt),
    change: status('draining', 'active'),
    recordedAgo: 3 * HOUR + 10 * MINUTE,
  }),
  trailEntry({
    action: 'dataplane.drained',
    actor: operator(OPERATORS.baptiste),
    target: plane(PLANE.frankfurt),
    change: status('active', 'draining'),
    recordedAgo: 3 * HOUR + 55 * MINUTE,
  }),
  trailEntry({
    action: 'operator.granted',
    actor: operator(OPERATORS.baptiste),
    target: { kind: 'operator', subject: OPERATORS.karim },
    change: {
      before: { rights: ['view_estate'] },
      after: { rights: ['view_estate', 'act_on_tenant'] },
    },
    recordedAgo: 1 * DAY + 5 * HOUR,
  }),
  trailEntry({
    action: 'dataplane.registered',
    actor: { kind: 'system' },
    target: plane(PLANE.warsaw),
    recordedAgo: 2 * DAY,
  }),
  trailEntry({
    action: 'feature.default_changed',
    actor: operator(OPERATORS.baptiste),
    target: { kind: 'feature', key: 'customer_cloud' },
    change: { before: { enabled_by_default: true }, after: { enabled_by_default: false } },
    recordedAgo: 4 * DAY + 2 * HOUR,
  }),
  trailEntry({
    action: 'dataplane.returned_to_service',
    actor: operator(OPERATORS.amelie),
    target: plane(PLANE.amsterdam),
    change: status('disabled', 'active'),
    recordedAgo: 5 * DAY - 25 * MINUTE,
  }),
  trailEntry({
    action: 'dataplane.disabled',
    actor: operator(OPERATORS.amelie),
    target: plane(PLANE.amsterdam),
    change: status('active', 'disabled'),
    recordedAgo: 5 * DAY,
  }),
  trailEntry({
    action: 'operator.revoked',
    actor: operator(OPERATORS.baptiste),
    target: { kind: 'operator', subject: OPERATORS.lea },
    change: { before: { rights: ['view_estate'] }, after: { rights: [] } },
    recordedAgo: 9 * DAY,
  }),
  trailEntry({
    action: 'dataplane.registered',
    actor: operator(OPERATORS.baptiste),
    target: plane(PLANE.northwind),
    recordedAgo: 14 * DAY,
  }),
  trailEntry({
    action: 'dataplane.registered',
    actor: { kind: 'system' },
    target: plane(PLANE.ferrislabs),
    recordedAgo: 21 * DAY,
  }),
  trailEntry({
    action: 'feature.default_changed',
    actor: operator(OPERATORS.baptiste),
    target: { kind: 'feature', key: 'customer_cloud' },
    change: { before: { enabled_by_default: false }, after: { enabled_by_default: true } },
    recordedAgo: 18 * DAY,
  }),
  trailEntry({
    action: 'dataplane.returned_to_service',
    actor: { kind: 'api', client_id: 'maintenance-cron' },
    target: plane(PLANE.amsterdam),
    change: status('draining', 'active'),
    recordedAgo: 21 * DAY - 2 * HOUR,
  }),
  trailEntry({
    action: 'dataplane.drained',
    actor: { kind: 'api', client_id: 'maintenance-cron' },
    target: plane(PLANE.amsterdam),
    change: status('active', 'draining'),
    recordedAgo: 21 * DAY,
  }),
  trailEntry({
    action: 'operator.granted',
    actor: operator(OPERATORS.baptiste),
    target: { kind: 'operator', subject: OPERATORS.lea },
    change: { before: { rights: [] }, after: { rights: ['view_estate'] } },
    recordedAgo: 40 * DAY,
  }),
  trailEntry({
    action: 'dataplane.registered',
    actor: operator(OPERATORS.baptiste),
    target: plane(PLANE.frankfurt),
    recordedAgo: 75 * DAY,
  }),
  trailEntry({
    action: 'dataplane.registered',
    actor: operator(OPERATORS.baptiste),
    target: plane(PLANE.amsterdam),
    recordedAgo: 90 * DAY,
  }),
  trailEntry({
    action: 'operator.granted',
    actor: operator(OPERATORS.baptiste),
    target: { kind: 'operator', subject: OPERATORS.amelie },
    change: {
      before: { rights: [] },
      after: { rights: ['view_estate', 'operate_fleet', 'act_on_tenant'] },
    },
    recordedAgo: 110 * DAY,
  }),
  trailEntry({
    action: 'dataplane.registered',
    actor: operator(OPERATORS.baptiste),
    target: plane(PLANE.paris),
    recordedAgo: 120 * DAY,
  }),
]
