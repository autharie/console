import type { Schemas } from '@/api/api.client'
import { INVITATIONS, MEMBERS, ROLES } from '@/data/fixtures'

interface OrganisationsDb {
  members: Schemas.Member[]
  invitations: Schemas.Invitation[]
  roles: Schemas.Role[]
  mcpEnabled: boolean
}

export const organisationsDb: OrganisationsDb = {
  members: structuredClone(MEMBERS),
  invitations: structuredClone(INVITATIONS),
  roles: structuredClone(ROLES),
  mcpEnabled: true,
}
