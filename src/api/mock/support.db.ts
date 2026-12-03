import { TICKETS } from '@/domain/support/data/tickets'
import { snapshotDeployment, snapshotOrganisation } from '@/domain/support/snapshot'
import { diagnostics, triage } from '@/domain/support/triage'
import type {
  NewTicketInput,
  Ticket,
  TicketActor,
  TicketContext,
  TicketMessage,
  TicketStatus,
} from '@/domain/support/types'
import { NOW } from '@/lib/seeded'

import { respond } from './respond'

const FIRST_NEW_NUMBER = 1051
const AUTHORS = {
  customer: { who: 'you', name: 'Nathael Bonnal' },
  staff: { who: 'sup', name: 'Nathael B. (Autharie)' },
} as const

const db = {
  tickets: structuredClone(TICKETS),
  tick: 0,
}

const tickNow = () => NOW.getTime() + ++db.tick * 60000

function find(id: string): Ticket {
  const found = db.tickets.find((t) => t.id === id)
  if (!found) throw new Error('This request does not exist.')
  return found
}

const newMessage = (
  who: TicketMessage['who'],
  name: string,
  at: number,
  text: string,
  withTriage?: TicketMessage['triage']
): TicketMessage => ({ id: crypto.randomUUID(), who, name, at, text, triage: withTriage })

const snapshot = (t: Pick<Ticket, 'type' | 'deploymentId' | 'orgName' | 'hints'>): TicketContext =>
  t.type === 'dep' && t.deploymentId
    ? snapshotDeployment(t.deploymentId, t.orgName, t.hints)
    : snapshotOrganisation(t.orgName, t.hints)

export const waitingCount = (orgId: string): number =>
  db.tickets.filter((t) => t.orgId === orgId && t.status === 'wait').length

export const listTickets = () => respond(db.tickets)

export const getTicket = (id: string) => respond(db.tickets.find((t) => t.id === id) ?? null)

export function createTicket(input: NewTicketInput) {
  const at = tickNow()
  const context = snapshot(input)
  const created = db.tickets.filter((t) => Number(t.reference.slice(4)) >= FIRST_NEW_NUMBER).length
  const ticket: Ticket = {
    id: crypto.randomUUID(),
    reference: `SUP-${FIRST_NEW_NUMBER + created}`,
    orgId: input.orgId,
    orgName: input.orgName,
    type: input.type,
    deploymentId: input.type === 'dep' ? input.deploymentId : undefined,
    deploymentName: input.type === 'dep' ? input.deploymentName : undefined,
    category: input.category,
    severity: input.type === 'dep' ? input.severity : 'question',
    subject: input.subject.trim(),
    status: 'open',
    createdAt: at,
    updatedAt: at,
    requester: AUTHORS.customer.name,
    context,
    hints: input.hints,
    messages: [
      newMessage('you', AUTHORS.customer.name, at, input.body.trim()),
      newMessage('agent', 'Autharie assistant', at, '', triage(context, input.category)),
    ],
  }
  db.tickets.unshift(ticket)
  return respond(ticket)
}

type ReplyInput = { id: string; actor: TicketActor; text: string; note: boolean }

export function replyTicket({ id, actor, text, note }: ReplyInput) {
  const ticket = find(id)
  const at = tickNow()
  const author = AUTHORS[actor]
  ticket.messages.push(newMessage(note ? 'note' : author.who, author.name, at, text.trim()))
  ticket.updatedAt = at
  if (!note) ticket.status = actor === 'staff' ? 'wait' : 'open'
  return respond(ticket)
}

export function resolveTicket({ id, actor }: { id: string; actor: TicketActor }) {
  const ticket = find(id)
  const at = tickNow()
  ticket.status = 'done'
  ticket.updatedAt = at
  ticket.messages.push(
    newMessage('sup', 'Autharie', at, `Marked as resolved by ${AUTHORS[actor].name}.`)
  )
  return respond(ticket)
}

export function reopenTicket(id: string) {
  const ticket = find(id)
  ticket.status = 'open'
  ticket.updatedAt = tickNow()
  return respond(ticket)
}

export function runDiagnostics(id: string) {
  const ticket = find(id)
  const at = tickNow()
  ticket.messages.push(
    newMessage('agent', 'Autharie assistant', at, '', diagnostics(ticket.context))
  )
  return respond(ticket)
}

export function setTicketStatus({ id, status }: { id: string; status: TicketStatus }) {
  const ticket = find(id)
  ticket.status = status
  ticket.updatedAt = tickNow()
  return respond(ticket)
}
