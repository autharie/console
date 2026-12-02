import type { Schemas } from '@/api/api.client'
import type { ActivityEntry } from '@/domain/deployments/overview/activity-feed'
import type { AvailabilityDay } from '@/domain/deployments/overview/availability-history'
import type { InstanceFacts } from '@/domain/deployments/overview/instance-summary'
import type {
  TrafficMetric,
  TrafficRange,
  TrafficSeries,
} from '@/domain/deployments/overview/traffic-panel'
import { totalOf } from '@/domain/deployments/overview/traffic'
import { CAN, maskFrom } from '@/domain/organisations/permissions'
import { CLUSTER_PROFILE } from './cluster'
import { FEATURED_DEPLOYMENT_ID, ORGANISATION_ID, OWNER_ID } from './ids'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const ago = (ms: number) => new Date(Date.now() - ms).toISOString()
const ahead = (ms: number) => new Date(Date.now() + ms).toISOString()

/* ------------------------------------------------------------ deployments */

function deployment(
  entry: Pick<
    Schemas.Deployment,
    'id' | 'name' | 'kind' | 'status' | 'namespace' | 'created_at' | 'resources'
  > &
    Partial<Pick<Schemas.Deployment, 'distribution' | 'offer'>>
): Schemas.Deployment {
  return {
    organisation_id: ORGANISATION_ID,
    distribution: 'shared',
    ...entry,
  } as Schemas.Deployment
}

export const DEPLOYMENTS: Schemas.Deployment[] = [
  deployment({
    id: FEATURED_DEPLOYMENT_ID,
    name: 'iam',
    kind: 'ferriskey',
    status: 'successful',
    namespace: 'iam-7f3c2a',
    created_at: ago(9 * DAY),
    resources: { cpu_millis: 1000, memory_mib: 2048, storage_gib: 20 },
    offer: 'standard',
  }),
  deployment({
    id: 'dep_byoc_prod',
    name: 'byoc-prod',
    kind: 'ferriskey',
    status: 'successful',
    namespace: 'byoc-prod-5e90ab',
    created_at: ago(21 * DAY),
    resources: { cpu_millis: 2000, memory_mib: 4096, storage_gib: 40 },
    distribution: { customer_cloud: { credential_id: 'cred_prod', profile: CLUSTER_PROFILE } },
    offer: 'private',
  }),
  deployment({
    id: 'dep_auth_staging',
    name: 'auth-staging',
    kind: 'ferriskey',
    status: 'in_progress',
    namespace: 'auth-staging-91be04',
    created_at: ago(3 * MINUTE),
    resources: { cpu_millis: 500, memory_mib: 1024, storage_gib: 10 },
  }),
  deployment({
    id: 'dep_legacy_sso',
    name: 'legacy-sso',
    kind: 'keycloak',
    status: 'stopped',
    namespace: 'legacy-sso-2d77f1',
    created_at: ago(41 * DAY),
    resources: { cpu_millis: 2000, memory_mib: 4096, storage_gib: 40 },
  }),
  deployment({
    id: 'dep_sandbox_test',
    name: 'sandbox-test',
    kind: 'ferriskey',
    status: 'failed',
    namespace: 'sandbox-test-c3a8d9',
    created_at: ago(2 * DAY),
    resources: { cpu_millis: 250, memory_mib: 512, storage_gib: 5 },
  }),
]

export const FEATURED_DEPLOYMENT = DEPLOYMENTS[0]

/* ---------------------------------------------------------------- offers */

export const OFFERS: Schemas.OfferAvailability[] = [
  {
    offer: 'free',
    open: true,
    resources: { cpu_millis: 250, memory_mib: 512, storage_gib: 5 },
    shares_a_cluster: true,
  },
  {
    offer: 'sandbox',
    open: true,
    resources: { cpu_millis: 500, memory_mib: 1024, storage_gib: 10 },
    shares_a_cluster: true,
  },
  {
    offer: 'standard',
    open: true,
    resources: { cpu_millis: 1000, memory_mib: 2048, storage_gib: 20 },
    shares_a_cluster: true,
  },
  {
    offer: 'scale',
    open: false,
    resources: { cpu_millis: 2000, memory_mib: 4096, storage_gib: 40 },
    shares_a_cluster: true,
  },
  {
    offer: 'private',
    open: false,
    resources: { cpu_millis: 4000, memory_mib: 8192, storage_gib: 80 },
    shares_a_cluster: false,
  },
]

export const RELEASES: Schemas.Release[] = [
  {
    id: { kind: 'ferriskey', version: '0.9.3' },
    status: 'available',
    risk: 'none',
    notes: 'Fixes and a faster token endpoint.',
    created_at: ago(2 * DAY),
    updated_at: ago(2 * DAY),
    steps_through: [],
    rollout: { percentage: 100, pilot_organisations: [] },
  },
]

/* --------------------------------------------------------- organisation */

const roleOf = (id: string, name: string, bits: number[]): Schemas.Role => ({
  id,
  name,
  permissions: maskFrom(bits),
  created_at: ago(30 * DAY),
})

export const ROLES: Schemas.Role[] = [
  roleOf('role_admin', 'Administrator', [
    CAN.viewOrganisation,
    CAN.manageOrganisation,
    CAN.viewInstances,
    CAN.createInstances,
    CAN.manageInstances,
    CAN.deleteInstances,
    CAN.viewMembers,
    CAN.inviteMembers,
    CAN.manageMembers,
    CAN.removeMembers,
    CAN.viewRoles,
    CAN.manageRoles,
    CAN.viewBackups,
    CAN.manageBackups,
  ]),
  roleOf('role_dev', 'Developer', [
    CAN.viewOrganisation,
    CAN.viewInstances,
    CAN.createInstances,
    CAN.manageInstances,
    CAN.viewBackups,
  ]),
  roleOf('role_billing', 'Billing', [CAN.viewOrganisation, CAN.viewBilling, CAN.manageBilling]),
]

const member = (
  id: string,
  userId: string,
  name: string,
  email: string,
  roles: Schemas.Role[],
  joinedDaysAgo: number
): Schemas.Member => ({
  id,
  user_id: userId,
  name,
  email,
  roles,
  organisation_id: ORGANISATION_ID,
  joined_at: ago(joinedDaysAgo * DAY),
})

export const MEMBERS: Schemas.Member[] = [
  member('mem_1', OWNER_ID, 'baptiste', 'baptiste@ferrislabs.example', [], 62),
  member('mem_2', 'usr_amelie', 'amélie', 'amelie@ferrislabs.example', [ROLES[0]], 40),
  member('mem_3', 'usr_karim', 'karim', 'karim@ferrislabs.example', [ROLES[1]], 18),
  member('mem_4', 'usr_lea', 'léa', 'lea@ferrislabs.example', [ROLES[2]], 6),
]

export const INVITATIONS: Schemas.Invitation[] = [
  {
    id: 'inv_1',
    email: 'noah@partner.example',
    created_at: ago(1 * DAY),
    expires_at: ahead(6 * DAY),
    organisation_id: ORGANISATION_ID,
    roles: [ROLES[1]],
  },
]

/* ---------------------------------------------------------- cloud accounts */

export const CREDENTIALS: Schemas.CloudCredentialResponse[] = [
  {
    id: 'cred_prod',
    label: 'Production',
    provider: 'scaleway',
    application_name: 'autharie-prod',
    created_at: ago(12 * DAY),
    scope_checked_at: ago(1 * HOUR),
  },
  {
    id: 'cred_sandbox',
    label: 'Sandbox project',
    provider: 'scaleway',
    application_name: 'autharie-sandbox',
    created_at: ago(3 * DAY),
    scope_checked_at: ago(1 * HOUR),
  },
]

/* ----------------------------------------------------------------- billing */

export const BILLING_ACCOUNT: Schemas.BillingAccountResponse = {
  name: 'FerrisLabs inc',
  email: 'billing@ferrislabs.example',
  siren: '912 345 678',
  vat_number: 'FR12912345678',
  address: {
    line1: '12 rue de la Paix',
    line2: null,
    postal_code: '75002',
    city: 'Paris',
    country: 'FR',
  },
  complete: true,
  payment_method: 'valid',
  card: { brand: 'visa', last4: '4242', exp_month: 12, exp_year: 2028 },
}

const periodOf = (monthsAgo: number) => {
  const date = new Date()
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() - monthsAgo)
  return date.toISOString().slice(0, 7)
}

export const STATEMENTS: Schemas.StatementSummary[] = [
  { period: periodOf(1), status: 'paid', total: 32400, hosted_invoice_url: '#' },
  { period: periodOf(2), status: 'paid', total: 32400, hosted_invoice_url: '#' },
  { period: periodOf(3), status: 'payment_failed', total: 22500, hosted_invoice_url: '#' },
]

export const ESTIMATE: Schemas.StatementResponse = {
  period: periodOf(0),
  status: 'estimate',
  total: 24400,
  lines: [
    {
      deployment_id: FEATURED_DEPLOYMENT_ID,
      tier: 'business',
      monthly_price: 22500,
      amount: 22500,
      covered_seconds: 9 * 86_400,
      starts_at: ago(9 * DAY),
      ends_at: ahead(21 * DAY),
    },
    {
      deployment_id: 'dep_auth_staging',
      tier: 'starter',
      monthly_price: 9900,
      amount: 1900,
      covered_seconds: 3 * 60,
      starts_at: ago(3 * MINUTE),
      ends_at: ahead(30 * DAY),
    },
  ],
}

export const DEPLOYMENT_NAMES: ReadonlyMap<string, string> = new Map(
  DEPLOYMENTS.map((entry) => [entry.id, entry.name])
)

/* ----------------------------------------------------- deployment overview */

export const FACTS: InstanceFacts = {
  kind: 'ferriskey',
  endpoint: 'https://iam.autharie.dev',
  issuer: 'https://iam.autharie.dev/realms/master',
  version: '0.9.2',
  latestVersion: '0.9.3',
  offer: 'Standard',
  resources: '1 vCPU · 2 Gi RAM · 20 Gi disk',
  runsOn: 'Shared data plane',
  region: 'fr-par',
  createdAt: Date.now() - 9 * DAY,
}

export const ACTIVITY: ActivityEntry[] = [
  { id: 'a1', type: 'deployment.backup', at: Date.now() - 3 * HOUR, outcome: 'done' },
  {
    id: 'a2',
    type: 'deployment.upgrade',
    at: Date.now() - 2 * DAY,
    outcome: 'done',
    detail: '0.9.1 → 0.9.2',
  },
  { id: 'a3', type: 'deployment.iam_settings', at: Date.now() - 3 * DAY, outcome: 'done' },
  { id: 'a4', type: 'deployment.network_access', at: Date.now() - 5 * DAY, outcome: 'done' },
  { id: 'a5', type: 'deployment.create', at: Date.now() - 9 * DAY, outcome: 'done' },
]

const startOfDay = (time: number) => Math.floor(time / DAY) * DAY

export const AVAILABILITY_DAYS: AvailabilityDay[] = Array.from({ length: 90 }, (_, index) => {
  const day = startOfDay(Date.now()) - (89 - index) * DAY
  if (index === 33) return { day, uptime: 0.93, downMinutes: 100 }
  if (index === 58 || index === 71) return { day, uptime: 0.992, downMinutes: 11 }
  return { day, uptime: 1, downMinutes: 0 }
})

export const UPTIME = 0.9987

const SLOTS: Record<TrafficRange, number> = { '24h': 96, '7d': 84, '30d': 30 }
const SPAN: Record<TrafficRange, number> = { '24h': DAY, '7d': 7 * DAY, '30d': 30 * DAY }
const WAVES: Record<TrafficRange, number> = { '24h': 2, '7d': 14, '30d': 4 }

const BASE: Record<TrafficMetric, number> = {
  requests: 420,
  logins: 38,
  active_users: 52,
  token_events: 190,
}

/** A fixed pseudo-random in [0, 1): the same chart on every load. */
const jitter = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

export function trafficFor(range: TrafficRange): TrafficSeries[] {
  const now = Date.now()
  const slots = SLOTS[range]
  const span = SPAN[range]

  return (Object.keys(BASE) as TrafficMetric[]).map((metric, metricIndex) => {
    const perSlot = metric === 'active_users' ? 1 : span / slots / (15 * MINUTE)
    const base =
      BASE[metric] *
      (metric === 'active_users' ? { '24h': 1, '7d': 2.2, '30d': 5.5 }[range] : perSlot)

    const points = Array.from({ length: slots }, (_, index) => {
      const wave = 0.65 + 0.35 * Math.sin((index / slots) * Math.PI * 2 * WAVES[range])
      const noise = 0.85 + 0.3 * jitter(index + metricIndex * 101)

      return {
        at: now - span + ((index + 1) * span) / slots,
        value: Math.round(base * wave * noise),
      }
    })

    const total = totalOf(points, metric)

    return { metric, points, previousTotal: total === null ? null : Math.round(total * 0.91) }
  })
}
