import type { Schemas } from '@/api/api.client'

import type { Member } from '../types'
import { formatShortDate } from './date'

export const NO_ROLE = 'No role'

export const roleLabel = (dto: Schemas.Member, ownerId: string | undefined) => {
  if (ownerId && dto.user_id === ownerId) return 'Owner'
  return dto.roles.length ? dto.roles.map((role) => role.name).join(', ') : NO_ROLE
}

export const toMember = (dto: Schemas.Member, ownerId: string | undefined): Member => ({
  userId: dto.user_id,
  roleIds: dto.roles.map((role) => role.id),
  name: dto.name,
  email: dto.email,
  role: roleLabel(dto, ownerId),
  since: formatShortDate(dto.joined_at),
})
