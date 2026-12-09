import type { Schemas } from '@/api/api.client'

import type { RoleSummary } from './iam-result'

export const MAX_ROLE_NAME = 100
export const MAX_ROLE_DESCRIPTION = 500
export const MAX_ROLE_PERMISSIONS = 100
export const MAX_PERMISSION_LENGTH = 64

const PERMISSION = /^[A-Za-z0-9_.:-]+$/

export type RoleDraft = {
  name: string
  description: string
  requireMfa: boolean
  permissions: string[]
}

export type RoleUpdate = {
  name?: string
  description?: string | null
  requireMfa?: boolean
  permissions?: string[]
}

export type RoleDraftErrors = { name?: string; description?: string; permissions?: string }

export const emptyRoleDraft = (): RoleDraft => ({
  name: '',
  description: '',
  requireMfa: false,
  permissions: [],
})

export const roleDraftFromRole = (role: RoleSummary): RoleDraft => ({
  name: role.name,
  description: role.description,
  requireMfa: role.requireMfa,
  permissions: [...role.permissions],
})

function hasControl(value: string): boolean {
  for (const char of value) {
    const code = char.charCodeAt(0)
    if (code < 32 || code === 127) return true
  }
  return false
}

export function nameError(value: string): string | undefined {
  const name = value.trim()
  if (name === '') return 'Give the role a name.'
  if (name.length > MAX_ROLE_NAME) return `Use at most ${MAX_ROLE_NAME} characters.`
  if (hasControl(name)) return 'Remove the control characters.'
  return undefined
}

export function descriptionError(value: string): string | undefined {
  if (value.length > MAX_ROLE_DESCRIPTION) return `Use at most ${MAX_ROLE_DESCRIPTION} characters.`
  if (hasControl(value)) return 'Remove the control characters.'
  return undefined
}

export function permissionsError(values: readonly string[]): string | undefined {
  if (values.length > MAX_ROLE_PERMISSIONS) {
    return `A role holds at most ${MAX_ROLE_PERMISSIONS} permissions.`
  }
  const bad = values.find(
    (value) => value.length === 0 || value.length > MAX_PERMISSION_LENGTH || !PERMISSION.test(value)
  )
  return bad === undefined ? undefined : `"${bad}" is not a valid permission.`
}

export function roleDraftErrors(draft: RoleDraft): RoleDraftErrors {
  const errors: RoleDraftErrors = {}
  const name = nameError(draft.name)
  if (name) errors.name = name
  const description = descriptionError(draft.description)
  if (description) errors.description = description
  const permissions = permissionsError(draft.permissions)
  if (permissions) errors.permissions = permissions
  return errors
}

export const hasRoleErrors = (errors: RoleDraftErrors): boolean => Object.keys(errors).length > 0

export const togglePermission = (list: readonly string[], key: string): string[] =>
  list.includes(key) ? list.filter((entry) => entry !== key) : [...list, key]

export function setPermissions(
  list: readonly string[],
  keys: readonly string[],
  on: boolean
): string[] {
  if (!on) return list.filter((entry) => !keys.includes(entry))
  return [...list, ...keys.filter((key) => !list.includes(key))]
}

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  const left = new Set(a)
  const right = new Set(b)
  return left.size === right.size && [...left].every((entry) => right.has(entry))
}

export function buildRoleUpdate(role: RoleSummary, draft: RoleDraft): RoleUpdate {
  const update: RoleUpdate = {}
  const name = draft.name.trim()
  if (name !== role.name.trim()) update.name = name
  const description = draft.description.trim()
  if (description !== role.description.trim()) update.description = description || null
  if (draft.requireMfa !== role.requireMfa) update.requireMfa = draft.requireMfa
  if (!sameSet(draft.permissions, role.permissions)) update.permissions = [...draft.permissions]
  return update
}

export const isEmptyUpdate = (update: RoleUpdate): boolean => Object.keys(update).length === 0

export function createOperation(draft: RoleDraft): Schemas.IamOperationBody {
  const description = draft.description.trim()
  return {
    type: 'roles.create',
    name: draft.name.trim(),
    ...(description ? { description } : {}),
    ...(draft.permissions.length ? { permissions: [...draft.permissions] } : {}),
  }
}

export function updateOperation(id: string, update: RoleUpdate): Schemas.IamOperationBody {
  return {
    type: 'roles.update',
    id,
    ...(update.name !== undefined ? { name: update.name } : {}),
    ...(update.description !== undefined ? { description: update.description } : {}),
    ...(update.requireMfa !== undefined ? { require_mfa: update.requireMfa } : {}),
    ...(update.permissions !== undefined ? { permissions: [...update.permissions] } : {}),
  }
}
