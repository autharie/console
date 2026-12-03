import type { Endpoint, HeaderPair, Policy, RetryPolicy } from '@/domain/shared/types'

export type { Endpoint, HeaderPair, RetryPolicy }

export type SsoState = '' | 'SAML' | 'OIDC' | 'pending'

export type IdentityOrg = {
  id: string
  name: string
  domain: string
  members: number
  sso: SsoState
  created: string
}

export type IdentityRole = {
  id: string
  name: string
  description: string
  users: number
  usedBy: string
  includes: string[]
}

export type PolicyEntry = Policy

export type EndpointPhase = 'Pending' | 'Active' | 'Failed'

export type ApiEndpoint = Endpoint & {
  phase?: EndpointPhase
  reason?: string
  secretVersion?: number | null
}

export type EndpointDraft = Omit<Endpoint, 'id' | 'broken'>

export type EndpointOverlay = { enabled?: boolean; retry?: RetryPolicy | null }

export type DeliveryStatus = 'ok' | 'er' | 'wa'

export type Delivery = {
  id: string
  endpointId: string
  event: string
  at: number
  status: DeliveryStatus
  code: number
  ms: number
  attempts: number
  userIndex: number
  replayOf?: string
  replays: number
  replayResult?: 'ok' | 'er'
  api?: { lastError: string | null; updatedAt: number }
}

export type ApplicationKind = 'spa' | 'web' | 'native' | 'm2m' | 'mcp'

export type UserFilter = 'all' | 'nomfa' | 'locked' | 'unv'

export type SimWhen = 'wk' | 'we'

export type SimInput = { agent: string; tool: string; when: SimWhen }

export type SimResult = { allowed: boolean; why: string }

export type MetricKey = 'sig' | 'usr' | 'reg' | 'fail' | 'mfa' | 'tok'

export type MetricDef = {
  key: MetricKey
  label: string
  unit: string
  perDay: number
  kind: 'sum' | 'uniq'
  direction: 1 | -1
}

export type OverviewRange = '24h' | '7d' | '30d' | '90d' | 'custom'

export type DeliveryRange = '24h' | '7d' | '14d' | 'custom'

export type ReplaySummary = { ok: number; er: number; skip: number }
