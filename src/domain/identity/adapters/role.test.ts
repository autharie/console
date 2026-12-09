import { describe, expect, it } from 'vitest'

import { parseRoleDetail, parseRolePage, parseRoleRef } from './iam-result'
import { ALL_PERMISSIONS, PERMISSION_GROUPS, permissionLabel } from '../data/permissions'

const summary = {
  id: 'r1',
  name: 'support',
  description: '',
  permissions: ['view_users'],
  require_mfa: true,
  created_at: '2026-12-08T10:00:00Z',
}

describe('the role parsers', () => {
  it('reads a page of roles and its next page', () => {
    expect(parseRolePage({ items: [summary], next_page: 2 })).toEqual({
      items: [
        {
          id: 'r1',
          name: 'support',
          description: '',
          permissions: ['view_users'],
          requireMfa: true,
          createdAt: '2026-12-08T10:00:00Z',
        },
      ],
      nextPage: 2,
    })
  })

  it('has no next page when none is given', () => {
    expect(parseRolePage({ items: [] }).nextPage).toBeNull()
  })

  it('reads a role with its update date', () => {
    expect(parseRoleDetail({ ...summary, updated_at: '2026-12-09T10:00:00Z' }).updatedAt).toBe(
      '2026-12-09T10:00:00Z'
    )
    expect(parseRoleDetail(summary).updatedAt).toBeNull()
  })

  it('reads the id of a created, changed or deleted role', () => {
    expect(parseRoleRef({ id: 'r1' })).toEqual({ id: 'r1' })
  })

  it('refuses data it does not understand', () => {
    expect(() => parseRolePage({ items: 'x' })).toThrow()
    expect(() => parseRolePage({ items: [{ ...summary, permissions: [1] }] })).toThrow()
    expect(() => parseRolePage({ items: [{ ...summary, require_mfa: 'yes' }] })).toThrow()
    expect(() => parseRoleDetail(null)).toThrow()
    expect(() => parseRoleRef({})).toThrow()
  })
})

describe('the permission catalogue', () => {
  it('lists each permission once, in 11 groups', () => {
    expect(PERMISSION_GROUPS).toHaveLength(11)
    expect(ALL_PERMISSIONS).toHaveLength(31)
    expect(new Set(ALL_PERMISSIONS).size).toBe(31)
  })

  it('only holds permissions the API accepts', () => {
    for (const key of ALL_PERMISSIONS) expect(key).toMatch(/^[A-Za-z0-9_.:-]{1,64}$/)
  })

  it('labels a known permission and falls back to the key', () => {
    expect(permissionLabel('manage_users')).toBe('Manage Users')
    expect(permissionLabel('custom_thing')).toBe('custom_thing')
  })
})
