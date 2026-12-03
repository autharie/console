import type { Schemas } from '@/api/api.client'

import type { Organisation, OrganisationDetail } from '../types'
import { orgRef } from '../ref'

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

export const toOrganisation = (dto: Schemas.Organisation): Organisation => ({
  id: dto.id,
  name: dto.name,
  initials: initialsOf(dto.name),
  plan: dto.plan,
  ref: orgRef(dto.id),
})

export const toOrganisationDetail = (dto: Schemas.Organisation): OrganisationDetail => ({
  ...toOrganisation(dto),
  slug: dto.slug,
  ownerId: dto.owner_id,
  maxUsers: dto.limits.max_users,
  mcpEnabled: dto.mcp_enabled,
})
