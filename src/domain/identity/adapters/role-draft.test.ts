import { describe, expect, it } from 'vitest'

import type { RoleSummary } from './iam-result'
import {
  buildRoleUpdate,
  createOperation,
  emptyRoleDraft,
  hasRoleErrors,
  roleDraftErrors,
  roleDraftFromRole,
  setPermissions,
  togglePermission,
  updateOperation,
} from './role-draft'

const role: RoleSummary = {
  id: 'r1',
  name: 'support',
  description: 'Reads users',
  permissions: ['view_users', 'query_users'],
  requireMfa: false,
  createdAt: '2026-12-08T10:00:00Z',
}

describe('the role draft', () => {
  it('starts empty for a new role', () => {
    expect(emptyRoleDraft()).toEqual({
      name: '',
      description: '',
      requireMfa: false,
      permissions: [],
    })
  })

  it('copies the role it edits', () => {
    const draft = roleDraftFromRole(role)

    expect(draft).toEqual({
      name: 'support',
      description: 'Reads users',
      requireMfa: false,
      permissions: ['view_users', 'query_users'],
    })
    expect(draft.permissions).not.toBe(role.permissions)
  })
})

describe('the validators', () => {
  it('accepts a valid draft', () => {
    expect(hasRoleErrors(roleDraftErrors(roleDraftFromRole(role)))).toBe(false)
  })

  it('refuses a blank name', () => {
    expect(roleDraftErrors({ ...emptyRoleDraft(), name: '   ' }).name).toBeDefined()
  })

  it('refuses a name over 100 characters after trim', () => {
    expect(roleDraftErrors({ ...emptyRoleDraft(), name: 'a'.repeat(100) }).name).toBeUndefined()
    expect(
      roleDraftErrors({ ...emptyRoleDraft(), name: ` ${'a'.repeat(101)} ` }).name
    ).toBeDefined()
  })

  it('refuses a control character in the name and the description', () => {
    const errors = roleDraftErrors({ ...emptyRoleDraft(), name: 'a\tb', description: 'x\u0000' })

    expect(errors.name).toBeDefined()
    expect(errors.description).toBeDefined()
  })

  it('refuses a description over 500 characters', () => {
    const draft = { ...roleDraftFromRole(role), name: 'ok' }

    expect(roleDraftErrors({ ...draft, description: 'a'.repeat(500) }).description).toBeUndefined()
    expect(roleDraftErrors({ ...draft, description: 'a'.repeat(501) }).description).toBeDefined()
  })

  it('refuses more than 100 permissions and malformed ones', () => {
    const draft = { ...emptyRoleDraft(), name: 'ok' }
    const many = Array.from({ length: 101 }, (_, i) => `p${i}`)

    expect(roleDraftErrors({ ...draft, permissions: many }).permissions).toBeDefined()
    expect(
      roleDraftErrors({ ...draft, permissions: many.slice(0, 100) }).permissions
    ).toBeUndefined()
    expect(roleDraftErrors({ ...draft, permissions: ['bad perm'] }).permissions).toBeDefined()
    expect(roleDraftErrors({ ...draft, permissions: ['a'.repeat(65)] }).permissions).toBeDefined()
    expect(roleDraftErrors({ ...draft, permissions: ['a.b:c-d_e'] }).permissions).toBeUndefined()
  })
})

describe('the permission helpers', () => {
  it('toggles one permission', () => {
    expect(togglePermission(['a'], 'b')).toEqual(['a', 'b'])
    expect(togglePermission(['a', 'b'], 'a')).toEqual(['b'])
  })

  it('sets a whole group on or off without duplicates', () => {
    expect(setPermissions(['a', 'x'], ['a', 'b'], true)).toEqual(['a', 'x', 'b'])
    expect(setPermissions(['a', 'x', 'b'], ['a', 'b'], false)).toEqual(['x'])
  })
})

describe('the create operation', () => {
  it('sends the trimmed name and drops what is empty', () => {
    expect(createOperation({ ...emptyRoleDraft(), name: ' pharmacist ' })).toEqual({
      type: 'roles.create',
      name: 'pharmacist',
    })
  })

  it('sends the description and the permissions when there are some', () => {
    expect(
      createOperation({
        name: 'pharmacist',
        description: ' Dispenses ',
        requireMfa: true,
        permissions: ['view_users'],
      })
    ).toEqual({
      type: 'roles.create',
      name: 'pharmacist',
      description: 'Dispenses',
      permissions: ['view_users'],
    })
  })
})

describe('the update', () => {
  it('is empty when nothing changed', () => {
    expect(buildRoleUpdate(role, roleDraftFromRole(role))).toEqual({})
  })

  it('ignores whitespace around the name and the description', () => {
    const draft = { ...roleDraftFromRole(role), name: ' support ', description: ' Reads users ' }

    expect(buildRoleUpdate(role, draft)).toEqual({})
  })

  it('carries only the changed fields', () => {
    const draft = { ...roleDraftFromRole(role), name: 'helpdesk', requireMfa: true }

    expect(buildRoleUpdate(role, draft)).toEqual({ name: 'helpdesk', requireMfa: true })
  })

  it('clears the description with null', () => {
    expect(buildRoleUpdate(role, { ...roleDraftFromRole(role), description: '  ' })).toEqual({
      description: null,
    })
  })

  it('does not clear a description that was already empty', () => {
    const bare = { ...role, description: '' }

    expect(buildRoleUpdate(bare, roleDraftFromRole(bare))).toEqual({})
  })

  it('treats the permissions as a set', () => {
    const same = { ...roleDraftFromRole(role), permissions: ['query_users', 'view_users'] }
    const more = { ...roleDraftFromRole(role), permissions: ['query_users', 'view_users', 'x'] }

    expect(buildRoleUpdate(role, same)).toEqual({})
    expect(buildRoleUpdate(role, more)).toEqual({ permissions: ['query_users', 'view_users', 'x'] })
  })

  it('sends an empty list to drop every permission', () => {
    expect(buildRoleUpdate(role, { ...roleDraftFromRole(role), permissions: [] })).toEqual({
      permissions: [],
    })
  })

  it('maps to the wire body', () => {
    expect(
      updateOperation('r1', {
        name: 'helpdesk',
        description: null,
        requireMfa: true,
        permissions: ['a'],
      })
    ).toEqual({
      type: 'roles.update',
      id: 'r1',
      name: 'helpdesk',
      description: null,
      require_mfa: true,
      permissions: ['a'],
    })
    expect(updateOperation('r1', { permissions: [] })).toEqual({
      type: 'roles.update',
      id: 'r1',
      permissions: [],
    })
  })
})
