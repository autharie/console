export type TicketType = 'org' | 'dep'
export type TicketStatus = 'open' | 'wait' | 'done'
export type Severity = 'blocked' | 'degraded' | 'question'
export type MessageAuthor = 'you' | 'sup' | 'agent'
export type StatusFilter = 'all' | TicketStatus
export type TypeFilter = 'all' | TicketType

export type Triage = {
  route?: string
  cause: string
  conf: number | null
  ev: string[]
  steps: string[]
}

export type TicketMessage = {
  id: string
  who: MessageAuthor
  name: string
  at: number
  text: string
  triage?: Triage
}

export type TicketContext = Record<string, unknown>

export type SnapshotHints = { ref?: string; logs?: boolean }

export type Ticket = {
  id: string
  reference: string
  orgId: string
  orgName: string
  type: TicketType
  deploymentId?: string
  deploymentName?: string
  category: string
  severity: Severity
  subject: string
  status: TicketStatus
  createdAt: number
  updatedAt: number
  requester: string
  context: TicketContext
  hints: SnapshotHints
  messages: TicketMessage[]
}

export type NewTicketInput = {
  orgId: string
  orgName: string
  type: TicketType
  deploymentId?: string
  deploymentName?: string
  category: string
  severity: Severity
  subject: string
  body: string
  hints: SnapshotHints
}
