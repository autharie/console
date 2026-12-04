import type { Schemas } from '@/api/api.client'

export type ClientAction = 'approve' | 'block' | 'unblock' | 'rotate' | 'delete'

export type AccessStatus = { tone: 'ok' | 'wa' | 'er'; label: string }

export type ClientRow = {
  id: string
  name: string
  kind: string
  source: string
  status: AccessStatus
  lastSeen: string
  actions: ClientAction[]
}

const ACCESS: Record<Schemas.AccessState, AccessStatus> = {
  approved: { tone: 'ok', label: 'Approved' },
  pending: { tone: 'wa', label: 'Pending approval' },
  blocked: { tone: 'er', label: 'Blocked' },
}

const KIND: Record<Schemas.ClientKind, string> = {
  delegated: 'Delegated',
  autonomous: 'Autonomous',
}

const SOURCE: Record<Schemas.ClientSource, string> = {
  dynamic: 'Dynamic registration',
  metadata_document: 'Metadata document',
  autharie: 'Autharie',
  seen: 'Seen',
}

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

export const accessStatus = (access: Schemas.AccessState): AccessStatus => ACCESS[access]

export const kindLabel = (kind: Schemas.ClientKind) => KIND[kind]

export const sourceLabel = (source: Schemas.ClientSource) => SOURCE[source]

export function clientName(client: Pick<Schemas.AgentClient, 'name' | 'client_id'>): string {
  const name = client.name?.trim()
  return name ? name : client.client_id
}

export function clientActions(
  client: Pick<Schemas.AgentClient, 'access' | 'kind'>
): ClientAction[] {
  const actions: ClientAction[] = []
  if (client.access === 'pending') actions.push('approve')
  if (client.access !== 'blocked') actions.push('block')
  if (client.access === 'blocked') actions.push('unblock')
  if (client.kind === 'autonomous') actions.push('rotate')
  actions.push('delete')
  return actions
}

export function lastSeenLabel(iso: string | null | undefined, now: number): string {
  if (!iso) return 'Never'
  const at = Date.parse(iso)
  if (Number.isNaN(at)) return '—'
  const age = now - at
  if (age < MINUTE) return 'Just now'
  if (age < HOUR) return `${Math.floor(age / MINUTE)} min ago`
  if (age < DAY) return `${Math.floor(age / HOUR)} h ago`
  return `${Math.floor(age / DAY)} d ago`
}

export function clientRow(client: Schemas.AgentClient, now: number): ClientRow {
  return {
    id: client.client_id,
    name: clientName(client),
    kind: kindLabel(client.kind),
    source: sourceLabel(client.source),
    status: accessStatus(client.access),
    lastSeen: lastSeenLabel(client.last_seen_at, now),
    actions: clientActions(client),
  }
}
