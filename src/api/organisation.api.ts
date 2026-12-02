import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Schemas } from '@/api/api.client'
import { ORGANISATION_ID } from '@/data/ids'
import { organisationsDb } from './mock/organisations.db'
import { nextId, respond } from './mock/respond'

const WEEK_MS = 7 * 24 * 3_600_000

export const organisationKeys = {
  members: ['organisations', 'members'] as const,
  invitations: ['organisations', 'invitations'] as const,
  roles: ['organisations', 'roles'] as const,
  settings: ['organisations', 'settings'] as const,
}

const rolesOf = (ids: string[]) => organisationsDb.roles.filter((role) => ids.includes(role.id))

export const useGetMembers = () =>
  useQuery({ queryKey: organisationKeys.members, queryFn: () => respond(organisationsDb.members) })

export const useGetInvitations = () =>
  useQuery({
    queryKey: organisationKeys.invitations,
    queryFn: () => respond(organisationsDb.invitations),
  })

export const useGetRoles = () =>
  useQuery({ queryKey: organisationKeys.roles, queryFn: () => respond(organisationsDb.roles) })

export const useInviteMember = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: { email: string; roleIds: string[] }) => {
      const invitation: Schemas.Invitation = {
        id: nextId('inv', organisationsDb.invitations),
        email: request.email,
        created_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + WEEK_MS).toISOString(),
        organisation_id: ORGANISATION_ID,
        roles: rolesOf(request.roleIds),
      }
      organisationsDb.invitations = [...organisationsDb.invitations, invitation]
      return respond(invitation)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: organisationKeys.invitations }),
  })
}

export const useRevokeInvitation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (invitationId: string) => {
      organisationsDb.invitations = organisationsDb.invitations.filter(
        (entry) => entry.id !== invitationId
      )
      return respond(null)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: organisationKeys.invitations }),
  })
}

export const useRemoveMember = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (memberId: string) => {
      organisationsDb.members = organisationsDb.members.filter((entry) => entry.id !== memberId)
      return respond(null)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: organisationKeys.members }),
  })
}

export const useSetMemberRoles = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: { memberId: string; roleIds: string[] }) => {
      organisationsDb.members = organisationsDb.members.map((entry) =>
        entry.id === request.memberId ? { ...entry, roles: rolesOf(request.roleIds) } : entry
      )
      return respond(null)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: organisationKeys.members }),
  })
}

export const useCreateRole = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: { name: string; permissions: Schemas.Role['permissions'] }) => {
      const role: Schemas.Role = {
        id: nextId('role', organisationsDb.roles),
        name: request.name,
        permissions: request.permissions,
        created_at: new Date().toISOString(),
      }
      organisationsDb.roles = [...organisationsDb.roles, role]
      return respond(role)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: organisationKeys.roles }),
  })
}

export const useUpdateRole = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: {
      roleId: string
      name: string
      permissions: Schemas.Role['permissions']
    }) => {
      organisationsDb.roles = organisationsDb.roles.map((entry) =>
        entry.id === request.roleId
          ? { ...entry, name: request.name, permissions: request.permissions }
          : entry
      )
      return respond(null)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: organisationKeys.roles }),
  })
}

export const useDeleteRole = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (roleId: string) => {
      organisationsDb.roles = organisationsDb.roles.filter((entry) => entry.id !== roleId)
      return respond(null)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: organisationKeys.roles }),
  })
}

export const useGetOrganisationSettings = () =>
  useQuery({
    queryKey: organisationKeys.settings,
    queryFn: () => respond({ mcpEnabled: organisationsDb.mcpEnabled }),
  })

export const useSetMcpEnabled = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (enabled: boolean) => {
      organisationsDb.mcpEnabled = enabled
      return respond(null)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: organisationKeys.settings }),
  })
}
