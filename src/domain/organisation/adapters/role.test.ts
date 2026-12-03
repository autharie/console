import { describe, expect, it } from 'vitest'

import type { Member } from '@/domain/shared/types'

import { deleteBody, duplicateName, membersHolding, roleChoices, toCustomRole } from './role'

const member = (roleIds: string[]): Member => ({
  userId: 'u',
  roleIds,
  name: 'n',
  email: 'e',
  role: 'r',
  since: 's',
})

describe('role adapter', () => {
  it('maps the bitmask to labels and counts the members holding the role', () => {
    const role = toCustomRole({ id: 'r1', name: 'Ops', permissions: 0b101, created_at: '' }, [
      member(['r1']),
      member(['r2']),
      member(['r1', 'r2']),
    ])
    expect(role).toMatchObject({
      name: 'Ops',
      description: '',
      permissions: ['View deployments'],
      mask: 5n,
      members: 2,
    })
    expect(membersHolding('none', [member(['r1'])])).toBe(0)
  })

  it('keeps the administrator bit and low bits from a string mask', () => {
    const role = toCustomRole({
      id: 'r1',
      name: 'Root',
      permissions: '9223372036854775813',
      created_at: '',
    })
    expect(role.mask).toBe((1n << 63n) | 5n)
    expect(role.permissions).toEqual(['View deployments'])
  })

  it('numbers duplicates after the first copy', () => {
    expect(duplicateName('Ops', ['Ops'])).toBe('Ops (copy)')
    expect(duplicateName('Ops', ['Ops', 'Ops (copy)'])).toBe('Ops (copy 2)')
    expect(duplicateName('Ops', ['Ops (copy)', 'Ops (copy 2)'])).toBe('Ops (copy 3)')
  })

  it('words the delete confirmation from the holders count', () => {
    expect(deleteBody(0)).toBe('Nobody has this role yet, so nothing else changes.')
    expect(deleteBody(1)).toContain('1 member still has')
    expect(deleteBody(3)).toContain('3 members still have')
  })

  it('offers organisation roles plus no role', () => {
    expect(roleChoices([{ name: 'Ops' }], 'No role')).toEqual([
      { value: 'Ops', label: 'Ops' },
      { value: 'No role', label: 'No role' },
    ])
  })
})
