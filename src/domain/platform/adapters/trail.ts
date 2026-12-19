import type { Schemas } from '@/api/api.client'
import { formatShortDate } from '@/domain/shared/adapters/date'
import type { StaffAction, TrailEntry } from '../types'
import { formatStamp, shortSubject } from './format'
import { locationChange, locationKey } from './location'

const VERBS: Record<Schemas.FleetAuditAction, string> = {
  'dataplane.registered': 'registered',
  'dataplane.build_requested': 'requested the build of',
  'dataplane.reshape_requested': 'requested a new shape for',
  'dataplane.organisations_changed': 'changed the organisations of',
  'dataplane.drained': 'drained',
  'dataplane.disabled': 'disabled',
  'dataplane.returned_to_service': 'returned to service',
  'dataplane.credential_reissued': 're-issued the credential of',
  'dataplane.removed': 'removed',
  'operator.granted': 'granted operator rights to',
  'operator.revoked': 'revoked operator rights of',
  'feature.default_changed': 'changed the default of',
  'announcement.created': 'created',
  'announcement.updated': 'edited',
  'announcement.published': 'published',
  'announcement.scheduled': 'scheduled',
  'announcement.unpublished': 'unpublished',
  'announcement.image_set': 'set the image of',
  'announcement.image_removed': 'removed the image of',
  'announcement.deleted': 'deleted',
  'location.set': 'set',
  'location.removed': 'removed',
  'offer.created': 'created',
  'offer.updated': 'edited',
  'offer.deleted': 'deleted',
}

export function trailIcon(action: Schemas.FleetAuditAction): TrailEntry['icon'] {
  if (action === 'dataplane.credential_reissued') return 'key'
  if (action.startsWith('dataplane.') || action.startsWith('location.')) return 'server'
  if (action.startsWith('operator.')) return 'user'
  return 'flag'
}

export function actorName(actor: Schemas.FleetActor): string {
  if (actor.kind === 'operator') return `Operator ${shortSubject(actor.subject)}`
  if (actor.kind === 'api') return `API client ${shortSubject(actor.client_id)}`
  return 'System'
}

export function targetName(target: Schemas.FleetTarget, planeName: (id: string) => string): string {
  if (target.kind === 'data_plane') return planeName(target.id)
  if (target.kind === 'operator') return shortSubject(target.subject)
  if (target.kind === 'announcement') return `announcement ${shortSubject(target.id)}`
  if (target.kind === 'location') return `location ${locationKey(target.provider, target.region)}`
  if (target.kind === 'offer') return `offer ${target.code}`
  return target.key
}

const show = (value: unknown): string => {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
    return String(value)
  const json = JSON.stringify(value)
  return json.length > 60 ? `${json.slice(0, 57)}…` : json
}

export function changeDetail(change: Schemas.AuditChange | null | undefined): string {
  if (!change) return ''
  return `${show(change.before)} → ${show(change.after)}`
}

export const toTrailEntry = (
  entry: Schemas.FleetAuditEntry,
  planeName: (id: string) => string
): TrailEntry => ({
  id: entry.id,
  icon: trailIcon(entry.action),
  title: `${actorName(entry.actor)} ${VERBS[entry.action]} ${targetName(entry.target, planeName)}`,
  detail:
    (entry.target.kind === 'location' ? locationChange(entry.change) : null) ??
    changeDetail(entry.change),
  time: formatStamp(entry.recorded_at),
})

export const toStaffAction = (
  entry: Schemas.FleetAuditEntry,
  planeName: (id: string) => string
): StaffAction => ({
  who: actorName(entry.actor),
  what: `${VERBS[entry.action]} ${targetName(entry.target, planeName)}`,
  when: formatShortDate(entry.recorded_at),
})
