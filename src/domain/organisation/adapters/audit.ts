import type { Schemas } from '@/api/api.client'
import { refOf } from '@/domain/shared/ref'

import type { AuditEvent } from '../types'
import { DAY_MS, formatDayTime, shortId } from './format'

export const UNKNOWN_MEMBER = 'Unknown member'
export const SYSTEM_ACTOR = 'Autharie'
export const NO_SOURCE = '—'

export type AuditNames = {
  members: ReadonlyMap<string, string>
  deployments: ReadonlyMap<string, string>
}

export const actorName = (actor: Schemas.AuditActor, members: ReadonlyMap<string, string>) => {
  if (actor === 'System') return SYSTEM_ACTOR
  if ('User' in actor) return members.get(actor.User.user_id) ?? UNKNOWN_MEMBER
  return `API client ${actor.Api.client_id}`
}

const kindName = (kind: Schemas.AuditTargetKind) => (typeof kind === 'string' ? kind : kind.Custom)

export const targetName = (
  target: Schemas.AuditTarget,
  deployments: ReadonlyMap<string, string>
) => {
  if (target.kind === 'Deployment') {
    const name = deployments.get(target.id)
    if (name) return name
  }
  return `${kindName(target.kind)} ${shortId(target.id)}`
}

export const toAuditEvent = (
  dto: Schemas.AuditEntry,
  names: AuditNames,
  now: number
): AuditEvent => {
  const actor = actorName(dto.actor, names.members)
  const target = targetName(dto.target, names.deployments)
  return {
    id: dto.id,
    ref: refOf('evt', dto.id),
    time: formatDayTime(dto.recorded_at),
    recordedAt: dto.recorded_at,
    actor,
    action: dto.action,
    target,
    source: NO_SOURCE,
    ageDays: Math.max(0, Math.floor((now - new Date(dto.recorded_at).getTime()) / DAY_MS)),
    change: dto.change ?? null,
  }
}

export const toAuditEvents = (
  dtos: ReadonlyArray<Schemas.AuditEntry>,
  names: AuditNames,
  now: number
): AuditEvent[] => dtos.map((dto) => toAuditEvent(dto, names, now))

export const auditActors = (
  events: ReadonlyArray<AuditEvent>,
  memberNames: ReadonlyArray<string>
) => [...new Set([...memberNames, SYSTEM_ACTOR, ...events.map((e) => e.actor)])]

type Filters = {
  actor: string
  deployment: string
  days: number
  allActors: string
  allDeployments: string
}

export const filterAudit = (events: ReadonlyArray<AuditEvent>, f: Filters) =>
  events.filter(
    (e) =>
      e.ageDays < f.days &&
      (f.actor === f.allActors || e.actor === f.actor) &&
      (f.deployment === f.allDeployments || e.target === f.deployment)
  )

export const auditPayload = (event: AuditEvent) => ({
  id: event.ref,
  action: event.action,
  actor: event.actor,
  target: event.target,
  change: event.change,
  recorded_at: event.recordedAt,
})

const csvCell = (value: string) => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value)

export const auditCsv = (events: ReadonlyArray<AuditEvent>) =>
  [
    ['time', 'actor', 'action', 'target', 'change'],
    ...events.map((e) => [
      e.recordedAt,
      e.actor,
      e.action,
      e.target,
      e.change ? JSON.stringify(e.change) : '',
    ]),
  ]
    .map((row) => row.map(csvCell).join(','))
    .join('\n')

export const auditFilename = (now: Date) =>
  `audit-${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}.csv`
