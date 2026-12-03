import { USERS } from '@/domain/shared/data/users'
import type { Application, Endpoint, Policy, Realm, User } from '@/domain/shared/types'
import { APPLICATION_KINDS } from '@/domain/identity/data/constants'
import {
  DEFAULT_ROLE_NAMES,
  IDENTITY_ORGS,
  IDENTITY_ROLES,
} from '@/domain/identity/data/orgs-roles'
import { buildDeliveries } from '@/domain/identity/data/webhooks'
import { slug } from '@/domain/identity/lib/text'
import type {
  ApplicationKind,
  Delivery,
  IdentityOrg,
  IdentityRole,
  ReplaySummary,
  SsoState,
} from '@/domain/identity/types'
import { NOW } from '@/lib/seeded'

import { respond } from './respond'
import * as shared from './shared.db'

const db = {
  orgs: structuredClone(IDENTITY_ORGS),
  roles: structuredClone(IDENTITY_ROLES),
  defaultRoles: [...DEFAULT_ROLE_NAMES],
  deliveries: buildDeliveries(USERS.length),
  tick: 0,
}

export const peek = {
  users: shared.peek.users,
  user: shared.peek.user,
  applications: shared.peek.applications,
  application: shared.peek.application,
  orgs: () => db.orgs,
  org: (id: string) => db.orgs.find((o) => o.id === id),
  roles: () => db.roles,
  role: (id: string) => db.roles.find((r) => r.id === id),
  defaultRoles: () => db.defaultRoles,
  policies: shared.peek.policies,
  policy: shared.peek.policy,
  endpoints: shared.peek.webhooks,
  endpoint: shared.peek.webhook,
  deliveries: () => db.deliveries,
  delivery: (id: string) => db.deliveries.find((d) => d.id === id),
}

export const listOrgs = () => respond(db.orgs)
export const listRoles = () => respond(db.roles)
export const listDefaultRoles = () => respond(db.defaultRoles)
export const listDeliveries = () => respond(db.deliveries)

export type NewApplication = { name: string; kind: ApplicationKind; uri: string }

export function createApplication(input: NewApplication) {
  const name = input.name.trim()
  const machine = input.kind === 'm2m' || input.kind === 'mcp'
  const application: Application = {
    id: crypto.randomUUID(),
    name,
    type: APPLICATION_KINDS[input.kind],
    clientId: slug(name) + (input.kind === 'spa' ? '-spa' : ''),
    lastUsed: 'Never',
    usage: '0',
    usageUnit: machine ? 'tokens' : 'sign-ins',
    redirectUris: machine ? [] : [input.uri.trim()],
  }
  return shared.addApplication(application)
}

export type NewUser = { email: string; first: string; last: string; invite: boolean }

function makeUser(name: string, email: string, invite: boolean): User {
  return {
    id: crypto.randomUUID(),
    name,
    email,
    status: 'wa',
    statusLabel: invite ? 'Invitation sent' : 'Email not verified',
    mfa: '—',
    lastSignIn: 'Never',
    created: 'Today',
  }
}

export function createUser(input: NewUser) {
  const email = input.email.trim()
  const name = [input.first, input.last].join(' ').trim() || email.split('@')[0]
  const user = makeUser(name, email, input.invite)
  return shared.addUser(user)
}

export function importUsers(rows: ReadonlyArray<{ name: string; email: string }>, invite: boolean) {
  const created = [...rows].reverse().map((r) => makeUser(r.name, r.email, invite))
  created.forEach((user) => void shared.addUser(user))
  return respond(created.length)
}

export function setUserStatus(id: string, status: User['status'], statusLabel: string) {
  return shared.updateUser(id, { status, statusLabel })
}

export function createOrg(input: { name: string; domain: string; sso: SsoState }) {
  const org: IdentityOrg = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    domain: input.domain.trim().toLowerCase(),
    members: 0,
    sso: input.sso,
    created: 'Today',
  }
  db.orgs.push(org)
  return respond(org)
}

export function updateOrg(
  id: string,
  patch: Partial<Pick<IdentityOrg, 'name' | 'domain' | 'sso'>>
) {
  const org = db.orgs.find((o) => o.id === id)
  if (org) Object.assign(org, patch)
  return respond(org ?? null)
}

export function removeOrg(id: string) {
  db.orgs = db.orgs.filter((o) => o.id !== id)
  return respond(id)
}

export function createRole(input: { name: string; description: string; includes: string[] }) {
  const role: IdentityRole = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    description: input.description.trim() || '—',
    users: 0,
    usedBy: '—',
    includes: input.includes,
  }
  db.roles.push(role)
  return respond(role)
}

export function updateRole(id: string, description: string, includes: string[]) {
  const role = db.roles.find((r) => r.id === id)
  if (role) {
    role.description = description.trim() || '—'
    role.includes = includes
  }
  return respond(role ?? null)
}

export function removeRole(id: string) {
  const role = db.roles.find((r) => r.id === id)
  db.roles = db.roles.filter((r) => r.id !== id)
  if (role) db.defaultRoles = db.defaultRoles.filter((n) => n !== role.name)
  return respond(id)
}

export function addDefaultRole(name: string) {
  if (!db.defaultRoles.includes(name)) db.defaultRoles.push(name)
  return respond(name)
}

export function removeDefaultRole(name: string) {
  db.defaultRoles = db.defaultRoles.filter((n) => n !== name)
  return respond(name)
}

export function createPolicy(policy: Omit<Policy, 'id' | 'note'>) {
  return shared.addPolicy({ ...policy, id: crypto.randomUUID(), note: 'No calls yet' })
}

export const removePolicy = shared.removePolicy

export type EndpointDraft = Omit<Endpoint, 'id' | 'broken'>

export function createEndpoint(draft: EndpointDraft) {
  return shared.addWebhook({ ...draft, id: crypto.randomUUID(), broken: false })
}

export function updateEndpoint(id: string, draft: EndpointDraft) {
  const endpoint = shared.peek.webhook(id)
  const broken = Boolean(endpoint?.broken) && endpoint?.url === draft.url
  return shared.updateWebhook(id, { ...draft, broken })
}

export function setEndpointEnabled(id: string, enabled: boolean) {
  return shared.updateWebhook(id, { enabled })
}

export function removeEndpoint(id: string) {
  db.deliveries = db.deliveries.filter((d) => d.endpointId !== id)
  return shared.removeWebhook(id)
}

function appendDelivery(endpoint: Endpoint, event: string, from?: Delivery): Delivery {
  db.tick += 1
  const bad = endpoint.broken
  const delivery: Delivery = {
    id: crypto.randomUUID(),
    endpointId: endpoint.id,
    event,
    at: NOW.getTime() + db.tick * 60000,
    status: bad ? 'er' : 'ok',
    code: bad ? 410 : event === 'user.created' ? 201 : 200,
    ms: bad ? 110 : 60 + Math.round(Math.random() * 90),
    attempts: 1,
    userIndex: from ? from.userIndex : 0,
    replays: 0,
  }
  db.deliveries.unshift(delivery)
  return delivery
}

export function sendTestEvent(endpointId: string) {
  const endpoint = shared.peek.webhook(endpointId)
  if (!endpoint || !endpoint.enabled) return respond(null)
  return respond(appendDelivery(endpoint, endpoint.events[0]))
}

function replayOne(delivery: Delivery): Delivery | null {
  const endpoint = shared.peek.webhook(delivery.endpointId)
  if (!endpoint) return null
  const created = appendDelivery(endpoint, delivery.event, delivery)
  created.replayOf = delivery.id
  delivery.replays += 1
  delivery.replayResult = created.status === 'ok' ? 'ok' : 'er'
  return created
}

export function replayDelivery(id: string): Promise<Delivery | 'disabled' | null> {
  const delivery = db.deliveries.find((d) => d.id === id)
  const endpoint = delivery && shared.peek.webhook(delivery.endpointId)
  if (!delivery || !endpoint) return respond(null)
  if (!endpoint.enabled) return respond('disabled')
  return respond(replayOne(delivery))
}

export function replayDeliveries(ids: readonly string[]) {
  const summary: ReplaySummary = { ok: 0, er: 0, skip: 0 }
  ids.forEach((id) => {
    const delivery = db.deliveries.find((d) => d.id === id)
    const endpoint = delivery && shared.peek.webhook(delivery.endpointId)
    if (!delivery || !endpoint) return
    if (!endpoint.enabled) {
      summary.skip += 1
      return
    }
    const created = replayOne(delivery)
    if (created?.status === 'ok') summary.ok += 1
    else summary.er += 1
  })
  return respond(summary)
}

export const addRealm = (realm: Realm) => shared.addRealm(realm)
