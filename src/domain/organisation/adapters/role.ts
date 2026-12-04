import type { Schemas } from '@/api/api.client'
import type { Member } from '@/domain/shared/types'

import type { CustomRole } from '../types'
import { toPermissionMask, type RawMask } from '@/domain/shared/adapters/permissions'

import { labelsOfMask } from './permissions'

export type RoleDto = Omit<Schemas.Role, 'permissions'> & { permissions: RawMask }

export const membersHolding = (roleId: string, members: ReadonlyArray<Member>) =>
  members.filter((m) => m.roleIds.includes(roleId)).length

export const toCustomRole = (dto: RoleDto, members: ReadonlyArray<Member> = []): CustomRole => ({
  id: dto.id,
  name: dto.name,
  description: '',
  permissions: labelsOfMask(toPermissionMask(dto.permissions)),
  mask: toPermissionMask(dto.permissions),
  members: membersHolding(dto.id, members),
})

export const duplicateName = (name: string, taken: ReadonlyArray<string>) => {
  const first = `${name} (copy)`
  if (!taken.includes(first)) return first
  let n = 2
  while (taken.includes(`${name} (copy ${n})`)) n += 1
  return `${name} (copy ${n})`
}

export const deleteBody = (held: number) =>
  held
    ? `${held} member${held === 1 ? ' still has' : 's still have'} this role. Change their role first.`
    : 'Nobody has this role yet, so nothing else changes.'

export const roleChoices = (roles: ReadonlyArray<Pick<CustomRole, 'name'>>, noRole: string) => [
  ...roles.map((r) => ({ value: r.name, label: r.name })),
  { value: noRole, label: noRole },
]
