export type AuditEvent = {
  id: string
  time: string
  actor: string
  action: string
  target: string
  source: string
  ageDays: number
}

export type Invitation = {
  id: string
  email: string
  role: string
  sent: string
  expires: string
}

export type ApiToken = {
  id: string
  name: string
  role: string
  lastUsed: string
  expires: string
}

export type TokenExpiry = '30' | '90' | '365' | 'never'

export type CustomRole = {
  id: string
  name: string
  description: string
  permissions: string[]
}

export type ProviderKey = 'SCW' | 'OVH' | 'AWS'

export type Provider = {
  key: ProviderKey
  name: string
  connectedHint: string
  setupHint: string
}

export type CloudField = {
  key: string
  label: string
  placeholder?: string
  secret?: boolean
}

export type Credential = {
  id: string
  name: string
  provider: ProviderKey
  region: string
  lastChecked: string
}

export type Billing = {
  plan: string
  card: string
  cardExpiry: string
}

export type OrgProfile = {
  organisation: string
  role: string
  industry: string
  why: string
}

export type Invoice = {
  period: string
  number: string
  amount: string
}

export type PermissionRow = {
  label: string
  grants: [boolean, boolean, boolean, boolean, boolean]
}

export type AttentionKind = 'er' | 'wa' | 'in'

export type AttentionItem = {
  key: string
  kind: AttentionKind
  title: string
  detail: string
  action:
    | { type: 'retry'; deploymentId: string }
    | { type: 'plan' }
    | { type: 'upgrade'; deploymentId: string }
    | { type: 'pilot' }
}

export type FunnelDraft = {
  name: string
  region: string
  tier: string
  mau: number
}
