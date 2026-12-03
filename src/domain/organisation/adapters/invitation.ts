import type { Schemas } from '@/api/api.client'
import { formatShortDate } from '@/domain/shared/adapters/date'

import type { Invitation } from '../types'

export const NO_ROLE = 'No role'

export const isPending = (dto: Schemas.Invitation, now: number) =>
  !dto.revoked_at && !dto.accepted_at && new Date(dto.expires_at).getTime() > now

export const toInvitation = (dto: Schemas.Invitation): Invitation => ({
  id: dto.id,
  email: dto.email,
  role: dto.roles.length ? dto.roles.map((role) => role.name).join(', ') : NO_ROLE,
  sent: formatShortDate(dto.created_at),
  expires: formatShortDate(dto.expires_at),
})

export const toPendingInvitations = (
  dtos: ReadonlyArray<Schemas.Invitation>,
  now: number
): Invitation[] => dtos.filter((dto) => isPending(dto, now)).map(toInvitation)
