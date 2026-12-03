import type { StatusCode } from '@/domain/shared/types'

export type MetricKey = 'req' | 'sig' | 'mau' | 'tok'
export type TrafficRange = '24h' | '7d' | '30d'

export type Metric = {
  key: MetricKey
  label: string
  unit: string
  byRange: Record<TrafficRange, { value: number; delta: number }>
}

export type UptimeDay = { status: 'ok' | 'wa' | 'er'; date: string; note: string }

export type LogLevel = 'info' | 'warn' | 'error'
export type LogLevelFilter = 'all' | LogLevel
export type LogRange = '15m' | '1h' | '24h'
export type FieldValue = string | number

export type LogLine = {
  id: number
  t: number
  level: LogLevel
  source: string
  message: string
  fields: Record<string, FieldValue>
}

export type TraceStatus = 'ok' | 'wa' | 'er'
export type TraceKind = 'token' | 'account' | 'auth' | 'wk' | 'userinfo' | 'admin' | 'mcp'

export type Trace = {
  id: string
  op: string
  kind: TraceKind
  duration: number
  status: TraceStatus
  code: string
  t: number
  realm: string
  client: string
  smtp: boolean
}

export type ServiceKey = 'gateway' | 'api' | 'db' | 'crypto' | 'smtp' | 'policy' | 'cache'

export type Span = {
  name: string
  service: ServiceKey
  depth: number
  start: number
  duration: number
  attrs: Record<string, string>
  error: boolean
}

export type TraceFilter = 'all' | 'err' | 'slow'
export type TraceSort = 'dur' | 'time'

export type UsageRange = '7d' | '30d' | '90d'
export type ResourceRange = '1h' | '24h' | '7d'

export type Snapshot = {
  id: string
  name: string
  size: string
  kind: string
  status: StatusCode
  statusLabel: string
}

export type BackupSchedule = { frequency: string; at: string; retention: string }

export type Cidr = { id: string; range: string; label: string }

export type Grant = {
  id: string
  name: string
  issued: string
  expires: string
  state: 'active' | 'expired' | 'revoked'
}

export type GeneralSettings = { name: string; description: string; window: string }

export type DeploymentToggles = { auto: boolean; minor: boolean; extcopy: boolean }

export type DeploymentState = {
  saved: GeneralSettings
  toggles: DeploymentToggles
  schedule: BackupSchedule
  snapshots: Snapshot[]
  restored: string | null
  cidrs: Cidr[]
  grants: Grant[]
  offer: string
}

export type VersionHistoryEntry = { id: string; date: string; change: string; by: string }

export type Offer = { name: string; price: string; spec: string }
