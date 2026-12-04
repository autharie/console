import type { Schemas } from '@/api/api.client'
import type { Tenant } from '@/domain/shared/types'

export function toTenant(dto: Schemas.Tenant): Tenant | null {
  const { organisation } = dto
  if (organisation.status === 'Deleted') return null
  const suspended = organisation.status === 'Suspended'
  return {
    id: organisation.id,
    name: organisation.name,
    slug: organisation.slug,
    plan: organisation.plan,
    status: suspended ? 'er' : 'ok',
    statusLabel: suspended ? 'Suspended' : 'Active',
    deployments: dto.deployments,
    members: dto.members,
  }
}

export const toTenants = (dtos: ReadonlyArray<Schemas.Tenant>): Tenant[] =>
  dtos.flatMap((dto) => toTenant(dto) ?? [])
