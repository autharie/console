import {
  DEFAULT_ROLE_NAMES,
  IDENTITY_ORGS,
  IDENTITY_ROLES,
} from '@/domain/identity/data/orgs-roles'
import type { IdentityOrg, IdentityRole, SsoState } from '@/domain/identity/types'

import { respond } from './respond'

const db = {
  orgs: structuredClone(IDENTITY_ORGS),
  roles: structuredClone(IDENTITY_ROLES),
  defaultRoles: [...DEFAULT_ROLE_NAMES],
}

export const peek = {
  org: (id: string) => db.orgs.find((o) => o.id === id),
  role: (id: string) => db.roles.find((r) => r.id === id),
}

export const listOrgs = () => respond(db.orgs)
export const listRoles = () => respond(db.roles)
export const listDefaultRoles = () => respond(db.defaultRoles)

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
