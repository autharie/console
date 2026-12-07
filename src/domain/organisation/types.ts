export type AuditEvent = {
  id: string
  ref: string
  time: string
  recordedAt: string
  actor: string
  action: string
  target: string
  source: string
  ageDays: number
  change: { before: unknown; after: unknown } | null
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
  mask: bigint
  members: number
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
  created?: string
}

export type StatusTone = 'ok' | 'er' | 'wa' | 'in'

export type SubscribedDeployment = {
  id: string
  name: string
  offer: string
  price: string
  since: string
}

export type DeploymentsBilling = {
  rows: SubscribedDeployment[]
  total: string
  /** The same total as a bare amount, for a figure that carries its own unit. */
  monthly: string
}

export type CardInfo = {
  brand: string
  last4: string
  expiry: string
}

export type Billing = {
  plan: string
  card: string
  cardExpiry: string
  cardInfo: CardInfo | null
  email: string
  hasAccount: boolean
  paymentMethod: 'missing' | 'valid' | 'failing'
}

/** What the overview's bill tile shows: the month's summary and the monthly run rate. */
export type BillTileData = BillingSummary & { monthly: string }

export type BillingSummary = {
  title: string
  total: string
  deployments: number
}

export type DeploymentUsage = { mau: number; maxMau: number }

export type AvailabilityDay = { tone: 'ok' | 'er' | 'wa' | 'neutral'; date: string; label: string }

export type AvailabilitySummary = {
  uptime: number | null
  days: AvailabilityDay[]
  caption: string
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
  status: { tone: StatusTone; label: string }
  url: string | null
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
