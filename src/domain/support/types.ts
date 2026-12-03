export type TicketType = 'org' | 'dep'
export type TicketStatus = 'open' | 'wait' | 'done'
export type Severity = 'blocked' | 'degraded' | 'question'
export type MessageAuthor = 'you' | 'sup' | 'agent' | 'note'
export type StatusFilter = 'all' | TicketStatus
export type TypeFilter = 'all' | TicketType

export type Scalar = string | number | null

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

export type LogLine = { t: string; level: string; msg: string; src: string }
export type TraceLine = { op: string; ms: number; status: string }
export type ChangeLine = { at: string; actor: string; action: string; target: string }
export type DeploymentLine = {
  id: string
  status: string
  version: string
  region: string
  offer: string
  mau: string
}

export type TicketContext = {
  scope: 'deployment' | 'organisation'
  taken_at: string
  organisation: Record<string, Scalar>
  console?: Record<string, Scalar>
  deployment?: Record<string, Scalar>
  data_plane?: Record<string, Scalar>
  health?: Record<string, Scalar>
  affected_application?: Record<string, Scalar>
  deployments?: DeploymentLine[]
  billing?: Record<string, Scalar>
  recent_changes?: ChangeLine[]
  webhooks?: {
    endpoints: number
    failing: Array<{ name: string; last_status: string; since: string }>
  }
  logs?: LogLine[]
  traces?: TraceLine[]
}

export type SnapshotHints = { ref?: string; app?: string; logs?: boolean }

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

export type TicketActor = 'customer' | 'staff'
