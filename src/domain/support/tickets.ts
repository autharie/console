import { NOW } from '@/lib/seeded'

import { severityOf } from './data/catalog'
import type { StatusFilter, Ticket, TicketStatus, TypeFilter } from './types'

export const dueAt = (t: Ticket): number => t.createdAt + severityOf(t.severity).hours * 36e5

export const hasStaffReply = (t: Ticket): boolean => t.messages.some((m) => m.who === 'sup')

export const isOverdue = (t: Ticket): boolean =>
  t.status === 'open' && !hasStaffReply(t) && dueAt(t) < NOW.getTime()

export const minutesToDue = (t: Ticket): number => Math.round((dueAt(t) - NOW.getTime()) / 60000)

const STAFF_ORDER: Record<TicketStatus, number> = { open: 0, wait: 2, done: 3 }

export const sortForStaff = (tickets: readonly Ticket[]): Ticket[] =>
  [...tickets].sort((a, b) => STAFF_ORDER[a.status] - STAFF_ORDER[b.status] || dueAt(a) - dueAt(b))

export const countStatus = (tickets: readonly Ticket[], status: TicketStatus): number =>
  tickets.filter((t) => t.status === status).length

type Filters = { status: StatusFilter; type: TypeFilter; q: string }

export function filterTickets(tickets: readonly Ticket[], { status, type, q }: Filters): Ticket[] {
  const needle = q.toLowerCase()
  return tickets.filter(
    (t) =>
      (status === 'all' || t.status === status) &&
      (type === 'all' || t.type === type) &&
      (!needle ||
        `${t.subject} ${t.reference} ${t.deploymentName ?? ''}`.toLowerCase().includes(needle))
  )
}

export const staffStats = (tickets: readonly Ticket[]) => ({
  open: countStatus(tickets, 'open'),
  blocked: tickets.filter((t) => t.severity === 'blocked' && t.status !== 'done').length,
  overdue: tickets.filter(isOverdue).length,
  waiting: countStatus(tickets, 'wait'),
})
