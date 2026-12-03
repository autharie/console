import { APPLICATIONS } from '@/domain/shared/data/applications'
import { DATA_PLANES } from '@/domain/shared/data/data-planes'
import { DEPLOYMENTS } from '@/domain/shared/data/deployments'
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
import { WEBHOOKS } from '@/domain/shared/data/webhooks'
import type { Application, Deployment, Organisation, Realm, User } from '@/domain/shared/types'

import { respond } from './respond'

const db = {
  organisations: structuredClone(ORGANISATIONS),
  deployments: structuredClone(DEPLOYMENTS),
  realms: structuredClone(REALMS),
  applications: structuredClone(APPLICATIONS),
  users: structuredClone(USERS),
  members: structuredClone(MEMBERS),
  policies: structuredClone(POLICIES),
  webhooks: structuredClone(WEBHOOKS),
  dataPlanes: structuredClone(DATA_PLANES),
  tenants: structuredClone(TENANTS),
  releases: structuredClone(RELEASES),
  regions: structuredClone(REGIONS),
  tiers: structuredClone(TIERS),
  supportWaiting: { ...SUPPORT_WAITING },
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
export const getSupportWaiting = (organisation: string) =>
  respond(db.supportWaiting[organisation] ?? 0)

export function addOrganisation(organisation: Organisation) {
  db.organisations.push(organisation)
  return respond(organisation)
}

export function removeOrganisation(id: string) {
  db.organisations = db.organisations.filter((o) => o.id !== id)
  return respond(id)
}

export function addDeployment(deployment: Deployment) {
  db.deployments.push(deployment)
  return respond(deployment)
}

export function addRealm(realm: Realm) {
  db.realms.push(realm)
  return respond(realm)
}

export function addApplication(application: Application) {
  db.applications.push(application)
  return respond(application)
}

export function addUser(user: User) {
  db.users.push(user)
  return respond(user)
}

export function setMemberRole(email: string, role: string) {
  const member = db.members.find((m) => m.email === email)
  if (member) member.role = role
  return respond(member ?? null)
}

export function setSupportWaiting(organisation: string, count: number) {
  db.supportWaiting[organisation] = count
  return respond(count)
}
