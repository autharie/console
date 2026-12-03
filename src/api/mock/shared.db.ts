import { APPLICATIONS } from '@/domain/shared/data/applications'
import { DATA_PLANES } from '@/domain/shared/data/data-planes'
import { DEPLOYMENTS, FLEET_DEPLOYMENTS } from '@/domain/shared/data/deployments'
import { ENDPOINTS } from '@/domain/shared/data/endpoints'
import { EXIT_REASON_COUNTS, EXIT_REASON_LABEL } from '@/domain/shared/data/exit-reasons'
import { MEMBERS } from '@/domain/shared/data/members'
import { ORGANISATIONS } from '@/domain/shared/data/organisations'
import { POLICIES } from '@/domain/shared/data/policies'
import { REALMS, ISSUER } from '@/domain/shared/data/realms'
import { REGIONS } from '@/domain/shared/data/regions'
import { RELEASES } from '@/domain/shared/data/releases'
import { SUPPORT_WAITING } from '@/domain/shared/data/support'
import { TENANTS } from '@/domain/shared/data/tenants'
import { TIERS } from '@/domain/shared/data/tiers'
import { USERS } from '@/domain/shared/data/users'
import type {
  Application,
  DataPlane,
  Deployment,
  Endpoint,
  ExitSurvey,
  Organisation,
  Policy,
  Realm,
  Release,
  Tenant,
  User,
} from '@/domain/shared/types'

import { respond } from './respond'

const db = {
  organisations: structuredClone(ORGANISATIONS),
  deployments: structuredClone([...DEPLOYMENTS, ...FLEET_DEPLOYMENTS]),
  realms: structuredClone(REALMS),
  applications: structuredClone(APPLICATIONS),
  users: structuredClone(USERS),
  members: structuredClone(MEMBERS),
  policies: structuredClone(POLICIES),
  webhooks: structuredClone(ENDPOINTS),
  dataPlanes: structuredClone(DATA_PLANES),
  tenants: structuredClone(TENANTS),
  releases: structuredClone(RELEASES),
  regions: structuredClone(REGIONS),
  tiers: structuredClone(TIERS),
  supportWaiting: { ...SUPPORT_WAITING },
  exitReasons: structuredClone(EXIT_REASON_COUNTS),
  exitAnswers: [] as ExitSurvey[],
}

export type Family =
  | 'organisations'
  | 'deployments'
  | 'realms'
  | 'applications'
  | 'users'
  | 'members'
  | 'policies'
  | 'webhooks'
  | 'dataPlanes'
  | 'tenants'
  | 'releases'
  | 'exitSurveys'
  | 'supportWaiting'

const listeners = new Set<(family: Family) => void>()

export function subscribe(listener: (family: Family) => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const emit = (...families: Family[]) =>
  families.forEach((family) => listeners.forEach((l) => l(family)))

export const peek = {
  organisations: () => db.organisations,
  deployments: () => db.deployments,
  deployment: (id: string) => db.deployments.find((d) => d.id === id),
  deploymentByName: (name: string) => db.deployments.find((d) => d.name === name),
  realms: () => db.realms,
  applications: () => db.applications,
  application: (id: string) => db.applications.find((a) => a.id === id),
  users: () => db.users,
  user: (id: string) => db.users.find((u) => u.id === id),
  policies: () => db.policies,
  policy: (id: string) => db.policies.find((p) => p.id === id),
  webhooks: () => db.webhooks,
  webhook: (id: string) => db.webhooks.find((w) => w.id === id),
  dataPlanes: () => db.dataPlanes,
  dataPlane: (id: string) => db.dataPlanes.find((d) => d.id === id),
  tenants: () => db.tenants,
  tenant: (id: string) => db.tenants.find((t) => t.id === id),
  releases: () => db.releases,
  release: (version: string) => db.releases.find((r) => r.version === version),
}

export const listOrganisations = () => respond(db.organisations)
export const listDeployments = () => respond(db.deployments)
export const listRealms = () => respond(db.realms)
export const getIssuer = () => respond(ISSUER)
export const listApplications = () => respond(db.applications)
export const listUsers = () => respond(db.users)
export const listMembers = () => respond(db.members)
export const listPolicies = () => respond(db.policies)
export const listWebhooks = () => respond(db.webhooks)
export const listDataPlanes = () => respond(db.dataPlanes)
export const listTenants = () => respond(db.tenants)
export const listReleases = () => respond(db.releases)
export const listRegions = () => respond(db.regions)
export const listTiers = () => respond(db.tiers)
export const listExitSurveys = () => respond({ reasons: db.exitReasons, answers: db.exitAnswers })
export const getSupportWaiting = (organisation: string) =>
  respond(db.supportWaiting[organisation] ?? 0)

export function addOrganisation(organisation: Organisation) {
  db.organisations.push(organisation)
  emit('organisations')
  return respond(organisation)
}

export function removeOrganisation(id: string) {
  db.organisations = db.organisations.filter((o) => o.id !== id)
  emit('organisations')
  return respond(id)
}

export function addDeployment(deployment: Deployment) {
  db.deployments.push(deployment)
  emit('deployments')
  return respond(deployment)
}

export function addRealm(realm: Realm) {
  db.realms.push(realm)
  emit('realms')
  return respond(realm)
}

export function addApplication(application: Application) {
  db.applications.push(application)
  emit('applications')
  return respond(application)
}

export function addUser(user: User) {
  db.users.unshift(user)
  emit('users')
  return respond(user)
}

export function setMemberRole(email: string, role: string) {
  const member = db.members.find((m) => m.email === email)
  if (member) member.role = role
  emit('members')
  return respond(member ?? null)
}

export function setSupportWaiting(organisation: string, count: number) {
  db.supportWaiting[organisation] = count
  emit('supportWaiting')
  return respond(count)
}

export function updateDeployment(id: string, patch: Partial<Deployment>) {
  const deployment = db.deployments.find((d) => d.id === id)
  if (deployment) {
    const record: Record<string, unknown> = deployment
    Object.entries(patch).forEach(([key, value]) => {
      if (value === undefined) delete record[key]
      else record[key] = value
    })
  }
  emit('deployments')
  return respond(deployment ?? null)
}

export function removeDeployment(id: string) {
  db.deployments = db.deployments.filter((d) => d.id !== id)
  db.realms = db.realms.filter((r) => r.deploymentId !== id)
  emit('deployments', 'realms')
  return respond(id)
}

const RETRY_PATCH: Partial<Deployment> = {
  status: 'in',
  label: 'Provisioning',
  failure: undefined,
  version: '0.9.2',
  updated: 'Just now',
  updatedBy: 'Nathael B.',
  lastArchive: '—',
}

export const retryDeployment = (id: string) => updateDeployment(id, RETRY_PATCH)

export function firstFailedDeploymentId() {
  return db.deployments.find((d) => d.failure)?.id ?? null
}

export function mapStandardStorage() {
  const plane = db.dataPlanes.find((d) => d.name === 'de-fra-1')
  if (plane) {
    plane.status = 'ok'
    plane.label = 'Ready'
  }
  db.deployments
    .filter((d) => d.failure && d.dataPlane === 'de-fra-1')
    .forEach((d) => retryDeployment(d.id))
  emit('dataPlanes', 'deployments')
  return respond(plane ?? null)
}

export function updateTenant(id: string, patch: Partial<Tenant>) {
  const tenant = db.tenants.find((t) => t.id === id)
  if (tenant) Object.assign(tenant, patch)
  emit('tenants')
  return respond(tenant ?? null)
}

export const setTenantActive = (id: string, active: boolean) =>
  updateTenant(id, {
    status: active ? 'ok' : 'er',
    statusLabel: active ? 'Active' : 'Suspended',
  })

export function addDataPlane(plane: DataPlane) {
  db.dataPlanes.push(plane)
  emit('dataPlanes')
  return respond(plane)
}

export function updateDataPlane(id: string, patch: Partial<DataPlane>) {
  const plane = db.dataPlanes.find((d) => d.id === id)
  if (plane) Object.assign(plane, patch)
  emit('dataPlanes')
  return respond(plane ?? null)
}

export const setDataPlaneDraining = (id: string, draining: boolean) =>
  updateDataPlane(id, {
    status: draining ? 'wa' : 'ok',
    label: draining ? 'Draining' : 'Ready',
  })

export function addRelease(release: Release) {
  db.releases.unshift(release)
  emit('releases')
  return respond(release)
}

export function updateRelease(version: string, patch: Partial<Release>) {
  const release = db.releases.find((r) => r.version === version)
  if (release) Object.assign(release, patch)
  emit('releases')
  return respond(release ?? null)
}

export const withdrawRelease = (version: string) => updateRelease(version, { risk: 'withdrawn' })

export function updateUser(id: string, patch: Partial<User>) {
  const user = db.users.find((u) => u.id === id)
  if (user) Object.assign(user, patch)
  emit('users')
  return respond(user ?? null)
}

export function addPolicy(policy: Policy) {
  db.policies.push(policy)
  emit('policies')
  return respond(policy)
}

export function removePolicy(id: string) {
  db.policies = db.policies.filter((p) => p.id !== id)
  emit('policies')
  return respond(id)
}

export function addWebhook(webhook: Endpoint) {
  db.webhooks.push(webhook)
  emit('webhooks')
  return respond(webhook)
}

export function updateWebhook(id: string, patch: Partial<Endpoint>) {
  const webhook = db.webhooks.find((w) => w.id === id)
  if (webhook) Object.assign(webhook, patch)
  emit('webhooks')
  return respond(webhook ?? null)
}

export function removeWebhook(id: string) {
  db.webhooks = db.webhooks.filter((w) => w.id !== id)
  emit('webhooks')
  return respond(id)
}

export type NewExitSurvey = Omit<ExitSurvey, 'id'>

export function recordExitSurvey(input: NewExitSurvey) {
  const reason = EXIT_REASON_LABEL[input.reason] ?? input.reason
  const answer: ExitSurvey = { ...input, reason, id: crypto.randomUUID() }
  db.exitAnswers.push(answer)
  const row = db.exitReasons.find((x) => x.reason === reason)
  if (row) row.count += 1
  else db.exitReasons.push({ reason, count: 1 })
  emit('exitSurveys')
  return respond(answer)
}
