import { DEFAULT_ROLE_NAMES, IDENTITY_ROLES } from '@/domain/identity/data/orgs-roles'
import type { IdentityRole } from '@/domain/identity/types'

import { respond } from './respond'

const db = {
  roles: structuredClone(IDENTITY_ROLES),
  defaultRoles: [...DEFAULT_ROLE_NAMES],
}

export const peek = {
  role: (id: string) => db.roles.find((r) => r.id === id),
}

export const listRoles = () => respond(db.roles)
export const listDefaultRoles = () => respond(db.defaultRoles)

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
