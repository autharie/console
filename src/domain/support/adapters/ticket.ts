import type { Schemas } from '@/api/api.client'

import type {
  MessageAuthor,
  NewTicketInput,
  Severity,
  SnapshotHints,
  Ticket,
  TicketContext,
  TicketMessage,
  TicketStatus,
  TicketType,
  Triage,
} from '../types'

export type TicketNames = { orgId: string; orgName: string; deploymentName?: string }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string')

const toType = (scope: string): TicketType => (scope === 'deployment' ? 'dep' : 'org')

const toSeverity = (value: string): Severity =>
  value === 'blocked' || value === 'degraded' ? value : 'question'

const toStatus = (value: string): TicketStatus =>
  value === 'wait' || value === 'done' ? value : 'open'

const toAuthor = (kind: string): MessageAuthor =>
  kind === 'customer' ? 'you' : kind === 'agent' ? 'agent' : 'sup'

const toHints = (hints: ReadonlyArray<Record<string, unknown>>): SnapshotHints => {
  const ref = hints.map((h) => h.ref).find((value) => typeof value === 'string')
  return ref === undefined ? {} : { ref }
}

function toTriage(raw: Record<string, unknown> | null | undefined): Triage | undefined {
  if (!raw || typeof raw.cause !== 'string') return undefined
  const ev = raw.ev ?? []
  const steps = raw.steps ?? []
  if (!isStrings(ev) || !isStrings(steps)) return undefined
  return {
    route: typeof raw.route === 'string' ? raw.route : undefined,
    cause: raw.cause,
    conf: typeof raw.conf === 'number' ? raw.conf : null,
    ev,
    steps,
  }
}

export function toMessage(dto: Schemas.MessageView): TicketMessage {
  return {
    id: dto.id,
    who: toAuthor(dto.author_kind),
    name: dto.author_name,
    at: Date.parse(dto.created_at),
    text: dto.body,
    triage: toTriage(dto.triage),
  }
}

export function toTicket(dto: Schemas.TicketView, names: TicketNames): Ticket {
  const type = toType(dto.scope)
  return {
    id: dto.id,
    reference: dto.reference,
    orgId: names.orgId,
    orgName: names.orgName,
    type,
    deploymentId: dto.deployment_id ?? undefined,
    deploymentName:
      type === 'dep'
        ? (names.deploymentName ?? dto.application ?? dto.deployment_id ?? undefined)
        : undefined,
    category: dto.category,
    severity: toSeverity(dto.severity),
    subject: dto.subject,
    status: toStatus(dto.status),
    createdAt: Date.parse(dto.created_at),
    updatedAt: Date.parse(dto.updated_at),
    requester: dto.requester_name,
    context: isRecord(dto.context) ? dto.context : {},
    hints: toHints(dto.hints ?? []),
    messages: [],
  }
}

export const toThread = (dto: Schemas.TicketThreadView, names: TicketNames): Ticket => ({
  ...toTicket(dto.ticket, names),
  messages: dto.messages.map(toMessage),
})

export function toCreateRequest(input: NewTicketInput): Schemas.CreateTicketRequest {
  const dep = input.type === 'dep'
  return {
    scope: dep ? 'deployment' : 'organisation',
    category: input.category,
    severity: dep ? input.severity : 'question',
    subject: input.subject.trim(),
    description: input.body.trim(),
    context: {},
    hints: input.hints.ref ? [{ ref: input.hints.ref }] : [],
    deployment_id: dep ? input.deploymentId : undefined,
  }
}

export function dataPlaneName(context: TicketContext): string | undefined {
  const plane = context.data_plane
  if (!isRecord(plane)) return undefined
  return typeof plane.id === 'string' ? plane.id : undefined
}
