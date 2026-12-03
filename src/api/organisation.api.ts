import { useEffect, useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type { Deployment, Member } from '@/domain/shared/types'

import * as db from './mock/organisation.db'
import { useDeployments, useMembers } from './shared.api'

export const orgKeys = {
  all: ['organisation'] as const,
  audit: ['organisation', 'audit'] as const,
  invitations: ['organisation', 'invitations'] as const,
  tokens: ['organisation', 'tokens'] as const,
  credentials: ['organisation', 'credentials'] as const,
  customRoles: ['organisation', 'custom-roles'] as const,
  billing: ['organisation', 'billing'] as const,
  transfer: ['organisation', 'transfer'] as const,
  removedMembers: ['organisation', 'removed-members'] as const,
}

export const useAudit = () => {
  const client = useQueryClient()
  useEffect(
    () => db.subscribe(() => void client.invalidateQueries({ queryKey: orgKeys.audit })),
    [client]
  )
  return useQuery({ queryKey: orgKeys.audit, queryFn: db.listAudit })
}

export const useInvitations = () => {
  const client = useQueryClient()
  useEffect(
    () => db.subscribe(() => void client.invalidateQueries({ queryKey: orgKeys.invitations })),
    [client]
  )
  return useQuery({ queryKey: orgKeys.invitations, queryFn: db.listInvitations })
}

export const useTokens = () => {
  const client = useQueryClient()
  useEffect(
    () => db.subscribe(() => void client.invalidateQueries({ queryKey: orgKeys.tokens })),
    [client]
  )
  return useQuery({ queryKey: orgKeys.tokens, queryFn: db.listTokens })
}

export const useCredentials = () => {
  const client = useQueryClient()
  useEffect(
    () => db.subscribe(() => void client.invalidateQueries({ queryKey: orgKeys.credentials })),
    [client]
  )
  return useQuery({ queryKey: orgKeys.credentials, queryFn: db.listCredentials })
}

export const useCustomRoles = () => {
  const client = useQueryClient()
  useEffect(
    () => db.subscribe(() => void client.invalidateQueries({ queryKey: orgKeys.customRoles })),
    [client]
  )
  return useQuery({ queryKey: orgKeys.customRoles, queryFn: db.listCustomRoles })
}

export const useBilling = () => {
  const client = useQueryClient()
  useEffect(
    () => db.subscribe(() => void client.invalidateQueries({ queryKey: orgKeys.billing })),
    [client]
  )
  return useQuery({ queryKey: orgKeys.billing, queryFn: db.getBilling })
}

export const useTransfer = () => {
  const client = useQueryClient()
  useEffect(
    () => db.subscribe(() => void client.invalidateQueries({ queryKey: orgKeys.transfer })),
    [client]
  )
  return useQuery({ queryKey: orgKeys.transfer, queryFn: db.getTransfer })
}

export function useOrgMembers() {
  const members = useMembers()
  const client = useQueryClient()
  useEffect(
    () => db.subscribe(() => void client.invalidateQueries({ queryKey: orgKeys.removedMembers })),
    [client]
  )
  const removed = useQuery({ queryKey: orgKeys.removedMembers, queryFn: db.listRemovedMembers })
  const data = useMemo<Member[] | undefined>(
    () =>
      members.data && removed.data
        ? members.data.filter((m) => !removed.data.includes(m.email))
        : undefined,
    [members.data, removed.data]
  )
  return { data, isLoading: members.isLoading || removed.isLoading }
}

export function useOrgDeployments(orgId: string) {
  const deployments = useDeployments()
  const data = useMemo<Deployment[] | undefined>(
    () => deployments.data?.filter((d) => d.orgId === orgId),
    [deployments.data, orgId]
  )
  return { data, isLoading: deployments.isLoading }
}

export const useAddInvitations = () => useMutation({ mutationFn: db.addInvitations })
export const useAddToken = () => useMutation({ mutationFn: db.addToken })
export const useConnectProvider = () => useMutation({ mutationFn: db.connectProvider })
export const useAddCustomRole = () => useMutation({ mutationFn: db.addCustomRole })
export const useSwitchToStarter = () => useMutation({ mutationFn: db.switchToStarter })
export const useUpdateCard = () => useMutation({ mutationFn: db.updateCard })
export const useAddProfile = () => useMutation({ mutationFn: db.addProfile })
export { useRetryDeployment } from './shared.api'
export const useRemoveMember = () => useMutation({ mutationFn: db.removeMember })
export const useRevokeInvitation = () => useMutation({ mutationFn: db.revokeInvitation })
export const useRevokeToken = () => useMutation({ mutationFn: db.revokeToken })
export const useRotateCredential = () => useMutation({ mutationFn: db.rotateCredential })
export const useRemoveCredential = () => useMutation({ mutationFn: db.removeCredential })
export const useDeleteCustomRole = () => useMutation({ mutationFn: db.deleteCustomRole })
export const useDuplicateCustomRole = () => useMutation({ mutationFn: db.duplicateCustomRole })
export const useSetTransfer = () => useMutation({ mutationFn: db.setTransfer })

export const orgActions = {
  removeMember: db.removeMember,
  revokeInvitation: db.revokeInvitation,
  revokeToken: db.revokeToken,
  rotateCredential: db.rotateCredential,
  removeCredential: db.removeCredential,
  deleteCustomRole: db.deleteCustomRole,
  duplicateCustomRole: db.duplicateCustomRole,
  setTransfer: db.setTransfer,
  peekInvitation: db.peekInvitation,
  peekToken: db.peekToken,
  peekCredential: db.peekCredential,
  peekCustomRole: db.peekCustomRole,
}
