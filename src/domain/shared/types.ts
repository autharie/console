export type StatusCode = 'ok' | 'in' | 'er' | 'wa'

export type Organisation = {
  id: string
  name: string
  initials: string
  plan: string
  ref?: string
}

export type OrganisationDetail = Organisation & {
  slug: string
  ownerId: string
  maxUsers: number
  mcpEnabled: boolean
}

export type Deployment = {
  id: string
  orgId: string
  name: string
  status: StatusCode
  label: string
  region: string
  dataPlane: string
  plan: string
  version: string
  mau: number
  maxMau: number
  realms: number
  updated: string
  updatedBy: string
  failure?: string
  lastArchive?: string
}

export type Realm = {
  id: string
  deploymentId: string
  name: string
  mau: number
  applications: number
}

export type Application = {
  id: string
  name: string
  type: string
  clientId: string
  lastUsed: string
  usage: string
  usageUnit: string
  redirectUris: string[]
}

export type User = {
  id: string
  name: string
  email: string
  status: StatusCode
  statusLabel: string
  mfa: string
  lastSignIn: string
  created: string
}

export type Member = {
  userId: string
  roleIds: string[]
  name: string
  email: string
  role: string
  since: string
}

export type PolicySegment = { text: string; kind?: 'strong' | 'code' }

export type Policy = {
  id: string
  effect: 'permit' | 'forbid'
  segments: PolicySegment[]
  match: { agent: string; tools: string[]; weekdayHours?: boolean }
  note: string
}

export type Webhook = {
  id: string
  url: string
  events: string[]
  status: StatusCode
  label: string
  successRate: string
}

export type RetryPolicy = { att?: number; base?: number; max?: number; tot?: number }

export type HeaderPair = { name: string; value: string }

export type Endpoint = {
  id: string
  name: string
  url: string
  desc: string
  events: string[]
  enabled: boolean
  broken: boolean
  headers: HeaderPair[]
  retry: RetryPolicy | null
}

export type DataPlane = {
  id: string
  name: string
  provider: string
  region: string
  status: StatusCode
  label: string
  cpu: [number, number]
  memory: [number, number]
  storage: [number, number]
  deployments: number
  owner: string
  lastSeen: string
  version: string
}

export type Tenant = {
  id: string
  name: string
  slug: string
  plan: string
  status: StatusCode
  statusLabel: string
  deployments: number
  members: number
}

export type ReleaseRisk = 'none' | 'breaking' | 'withdrawn'

export type Release = {
  version: string
  risk: ReleaseRisk
  upgradesFrom: string
  minOperator: string
  published: string
  deployments: number
  notes: string
}

export type Region = {
  key: string
  city: string
  country: string
  dataPlane: string
}

export type Tier = {
  name: string
  basePrice: number
  includedMau: number
  overagePerMau: number
  blurb: string
  dataPlane: string
  backups: string
  sla: string
  regions: ReadonlyArray<string>
}

export type NotesGroup = {
  title: string
  items: Array<{ title: string; why: string }>
}

export type ExitReasonCount = { reason: string; count: number }

export type ExitSurvey = {
  id: string
  deployment: string
  reason: string
  comment: string
  score: number
}

export type ExitSurveys = { reasons: ExitReasonCount[]; answers: ExitSurvey[] }
