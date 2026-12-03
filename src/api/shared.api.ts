import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type { DataPlane, Deployment, Endpoint, Tenant, User } from '@/domain/shared/types'

import * as db from './mock/shared.db'

export const sharedKeys = {
  all: ['shared'] as const,
  organisations: ['shared', 'organisations'] as const,
  deployments: ['shared', 'deployments'] as const,
  realms: ['shared', 'realms'] as const,
  issuer: ['shared', 'issuer'] as const,
  applications: ['shared', 'applications'] as const,
  users: ['shared', 'users'] as const,
  members: ['shared', 'members'] as const,
  policies: ['shared', 'policies'] as const,
  webhooks: ['shared', 'webhooks'] as const,
  dataPlanes: ['shared', 'data-planes'] as const,
  tenants: ['shared', 'tenants'] as const,
  releases: ['shared', 'releases'] as const,
  exitSurveys: ['shared', 'exit-surveys'] as const,
  regions: ['shared', 'regions'] as const,
  tiers: ['shared', 'tiers'] as const,
  supportWaiting: (organisation: string) => ['shared', 'support-waiting', organisation] as const,
}

export const useOrganisations = () => {
  const client = useQueryClient()
  useEffect(
    () =>
      db.subscribe((changed) => {
        if (changed === 'organisations')
          void client.invalidateQueries({ queryKey: sharedKeys.organisations })
      }),
    [client]
  )
  return useQuery({ queryKey: sharedKeys.organisations, queryFn: db.listOrganisations })
}

export const useDeployments = () => {
  const client = useQueryClient()
  useEffect(
    () =>
      db.subscribe((changed) => {
        if (changed === 'deployments')
          void client.invalidateQueries({ queryKey: sharedKeys.deployments })
      }),
    [client]
  )
  return useQuery({ queryKey: sharedKeys.deployments, queryFn: db.listDeployments })
}

export const useRealms = () => {
  const client = useQueryClient()
  useEffect(
    () =>
      db.subscribe((changed) => {
        if (changed === 'realms') void client.invalidateQueries({ queryKey: sharedKeys.realms })
      }),
    [client]
  )
  return useQuery({ queryKey: sharedKeys.realms, queryFn: db.listRealms })
}

export const useApplications = () => {
  const client = useQueryClient()
  useEffect(
    () =>
      db.subscribe((changed) => {
        if (changed === 'applications')
          void client.invalidateQueries({ queryKey: sharedKeys.applications })
      }),
    [client]
  )
  return useQuery({ queryKey: sharedKeys.applications, queryFn: db.listApplications })
}

export const useUsers = () => {
  const client = useQueryClient()
  useEffect(
    () =>
      db.subscribe((changed) => {
        if (changed === 'users') void client.invalidateQueries({ queryKey: sharedKeys.users })
      }),
    [client]
  )
  return useQuery({ queryKey: sharedKeys.users, queryFn: db.listUsers })
}

export const useMembers = () => {
  const client = useQueryClient()
  useEffect(
    () =>
      db.subscribe((changed) => {
        if (changed === 'members') void client.invalidateQueries({ queryKey: sharedKeys.members })
      }),
    [client]
  )
  return useQuery({ queryKey: sharedKeys.members, queryFn: db.listMembers })
}

export const usePolicies = () => {
  const client = useQueryClient()
  useEffect(
    () =>
      db.subscribe((changed) => {
        if (changed === 'policies') void client.invalidateQueries({ queryKey: sharedKeys.policies })
      }),
    [client]
  )
  return useQuery({ queryKey: sharedKeys.policies, queryFn: db.listPolicies })
}

export const useWebhooks = () => {
  const client = useQueryClient()
  useEffect(
    () =>
      db.subscribe((changed) => {
        if (changed === 'webhooks') void client.invalidateQueries({ queryKey: sharedKeys.webhooks })
      }),
    [client]
  )
  return useQuery({ queryKey: sharedKeys.webhooks, queryFn: db.listWebhooks })
}

export const useDataPlanes = () => {
  const client = useQueryClient()
  useEffect(
    () =>
      db.subscribe((changed) => {
        if (changed === 'dataPlanes')
          void client.invalidateQueries({ queryKey: sharedKeys.dataPlanes })
      }),
    [client]
  )
  return useQuery({ queryKey: sharedKeys.dataPlanes, queryFn: db.listDataPlanes })
}

export const useTenants = () => {
  const client = useQueryClient()
  useEffect(
    () =>
      db.subscribe((changed) => {
        if (changed === 'tenants') void client.invalidateQueries({ queryKey: sharedKeys.tenants })
      }),
    [client]
  )
  return useQuery({ queryKey: sharedKeys.tenants, queryFn: db.listTenants })
}

export const useReleases = () => {
  const client = useQueryClient()
  useEffect(
    () =>
      db.subscribe((changed) => {
        if (changed === 'releases') void client.invalidateQueries({ queryKey: sharedKeys.releases })
      }),
    [client]
  )
  return useQuery({ queryKey: sharedKeys.releases, queryFn: db.listReleases })
}

export const useExitSurveys = () => {
  const client = useQueryClient()
  useEffect(
    () =>
      db.subscribe((changed) => {
        if (changed === 'exitSurveys')
          void client.invalidateQueries({ queryKey: sharedKeys.exitSurveys })
      }),
    [client]
  )
  return useQuery({ queryKey: sharedKeys.exitSurveys, queryFn: db.listExitSurveys })
}

export const useSupportWaiting = (organisation: string) => {
  const client = useQueryClient()
  useEffect(
    () =>
      db.subscribe((changed) => {
        if (changed === 'supportWaiting')
          void client.invalidateQueries({ queryKey: ['shared', 'support-waiting'] })
      }),
    [client]
  )
  return useQuery({
    queryKey: sharedKeys.supportWaiting(organisation),
    queryFn: () => db.getSupportWaiting(organisation),
  })
}

export const useIssuer = () => useQuery({ queryKey: sharedKeys.issuer, queryFn: db.getIssuer })
export const useRegions = () => useQuery({ queryKey: sharedKeys.regions, queryFn: db.listRegions })
export const useTiers = () => useQuery({ queryKey: sharedKeys.tiers, queryFn: db.listTiers })

export const useAddOrganisation = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.addOrganisation,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.organisations }),
  })
}

export const useRemoveOrganisation = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.removeOrganisation,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.organisations }),
  })
}

export const useAddDeployment = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.addDeployment,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.deployments }),
  })
}

export const useUpdateDeployment = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { id: string; patch: Partial<Deployment> }) =>
      db.updateDeployment(v.id, v.patch),
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.deployments }),
  })
}

export const useRemoveDeployment = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.removeDeployment,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: sharedKeys.deployments }),
        client.invalidateQueries({ queryKey: sharedKeys.realms }),
      ]),
  })
}

export const useRetryDeployment = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.retryDeployment,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.deployments }),
  })
}

export const useMapStandardStorage = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.mapStandardStorage,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: sharedKeys.dataPlanes }),
        client.invalidateQueries({ queryKey: sharedKeys.deployments }),
      ]),
  })
}

export const useAddRealm = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.addRealm,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.realms }),
  })
}

export const useAddApplication = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.addApplication,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.applications }),
  })
}

export const useAddUser = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.addUser,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.users }),
  })
}

export const useUpdateUser = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { id: string; patch: Partial<User> }) => db.updateUser(v.id, v.patch),
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.users }),
  })
}

export const useAddPolicy = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.addPolicy,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.policies }),
  })
}

export const useRemovePolicy = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.removePolicy,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.policies }),
  })
}

export const useAddWebhook = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.addWebhook,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.webhooks }),
  })
}

export const useUpdateWebhook = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { id: string; patch: Partial<Endpoint> }) => db.updateWebhook(v.id, v.patch),
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.webhooks }),
  })
}

export const useRemoveWebhook = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.removeWebhook,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.webhooks }),
  })
}

export const useUpdateTenant = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { id: string; patch: Partial<Tenant> }) => db.updateTenant(v.id, v.patch),
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.tenants }),
  })
}

export const useSetTenantActive = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { id: string; active: boolean }) => db.setTenantActive(v.id, v.active),
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.tenants }),
  })
}

export const useAddDataPlane = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.addDataPlane,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.dataPlanes }),
  })
}

export const useUpdateDataPlane = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { id: string; patch: Partial<DataPlane> }) => db.updateDataPlane(v.id, v.patch),
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.dataPlanes }),
  })
}

export const useSetDataPlaneDraining = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { id: string; draining: boolean }) => db.setDataPlaneDraining(v.id, v.draining),
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.dataPlanes }),
  })
}

export const useAddRelease = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.addRelease,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.releases }),
  })
}

export const useWithdrawRelease = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.withdrawRelease,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.releases }),
  })
}

export const useRecordExitSurvey = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.recordExitSurvey,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.exitSurveys }),
  })
}

export const useSetMemberRole = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { email: string; role: string }) => db.setMemberRole(v.email, v.role),
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.members }),
  })
}

export const useSetSupportWaiting = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { organisation: string; count: number }) =>
      db.setSupportWaiting(v.organisation, v.count),
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.all }),
  })
}
