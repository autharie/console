import type { Schemas } from '@/api/api.client'
import type { StatusCode } from '@/domain/shared/types'

export type PlatformDeployment = {
  id: string
  name: string
  organisationId: string
  organisation: string
  dataPlane: string
  offer: string
  status: StatusCode
  label: string
  lastArchive: string
  version: string
}

export type PlacedDeployment = {
  id: string
  name: string
  organisation: string
  cpu: string
  memory: string
  status: StatusCode
  label: string
}

export type UpgradeRequest = {
  id: string
  dataPlane: string
  version: string
  status: StatusCode
  label: string
  requested: string
}

export type FlagOverride = { value: boolean; by: string; at: string }

export type Flag = {
  key: string
  description: string
  defaultOn: boolean
  overrides: Record<string, FlagOverride>
}

export type FlagValue = 'def' | 'on' | 'off'

export type ExitReason = { reason: string; count: number }

export type TrailEntry = {
  id: string
  icon: 'sliders' | 'flag' | 'up' | 'server' | 'key' | 'user'
  title: string
  detail: string
  time: string
}

export type Signal = {
  id: string
  tone: 'er' | 'wa'
  title: string
  detail: string
  dataPlane: string
}

export type StaffAction = { who: string; what: string; when: string }

export type FleetVersion = { version: string; deployments: number }

export type OfferKey = 'sandbox' | 'starter' | 'business' | 'enterprise'

export type BillingOffer = {
  key: OfferKey
  name: string
  price: number
  customers: number
  growth: number
  swatch: string
}

export type SalesEvent = {
  id: string
  offer: OfferKey
  customer: string
  text: string
  amount: string
  date: string
}

export type NewDataPlane = {
  region: string
  organisationId: string
  cpuCores: number
  memoryGib: number
  storageGib: number
  maxDeployments: number | null
}

export type RegisteredCredential = { clientId: string; secret: string }

export type Release = {
  version: string
  status: Schemas.ReleaseStatus
  risk: Schemas.BreakingRisk
  audience: string
  global: boolean
  upgradesFrom: string
  minOperator: string
  published: string
  deployments: number
  notes: string
}

export type FlagAssignment = { key: string; tenantIds: string[]; value: 'on' | 'off' }

export type NewFlag = { key: string; description: string; defaultOn: boolean }
