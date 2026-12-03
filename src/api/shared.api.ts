import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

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
  regions: ['shared', 'regions'] as const,
  tiers: ['shared', 'tiers'] as const,
  supportWaiting: (organisation: string) => ['shared', 'support-waiting', organisation] as const,
}

export const useOrganisations = () =>
  useQuery({ queryKey: sharedKeys.organisations, queryFn: db.listOrganisations })
export const useDeployments = () =>
  useQuery({ queryKey: sharedKeys.deployments, queryFn: db.listDeployments })
export const useRealms = () => useQuery({ queryKey: sharedKeys.realms, queryFn: db.listRealms })
export const useIssuer = () => useQuery({ queryKey: sharedKeys.issuer, queryFn: db.getIssuer })
export const useApplications = () =>
  useQuery({ queryKey: sharedKeys.applications, queryFn: db.listApplications })
export const useUsers = () => useQuery({ queryKey: sharedKeys.users, queryFn: db.listUsers })
export const useMembers = () => useQuery({ queryKey: sharedKeys.members, queryFn: db.listMembers })
export const usePolicies = () =>
  useQuery({ queryKey: sharedKeys.policies, queryFn: db.listPolicies })
export const useWebhooks = () =>
  useQuery({ queryKey: sharedKeys.webhooks, queryFn: db.listWebhooks })
export const useDataPlanes = () =>
  useQuery({ queryKey: sharedKeys.dataPlanes, queryFn: db.listDataPlanes })
export const useTenants = () => useQuery({ queryKey: sharedKeys.tenants, queryFn: db.listTenants })
export const useReleases = () =>
  useQuery({ queryKey: sharedKeys.releases, queryFn: db.listReleases })
export const useRegions = () => useQuery({ queryKey: sharedKeys.regions, queryFn: db.listRegions })
export const useTiers = () => useQuery({ queryKey: sharedKeys.tiers, queryFn: db.listTiers })
export const useSupportWaiting = (organisation: string) =>
  useQuery({
    queryKey: sharedKeys.supportWaiting(organisation),
    queryFn: () => db.getSupportWaiting(organisation),
  })

function useSharedMutation<TVars, TResult>(
  mutationFn: (vars: TVars) => Promise<TResult>,
  keys: ReadonlyArray<readonly unknown[]>
) {
  const client = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey }))),
  })
}

export const useAddOrganisation = () =>
  useSharedMutation(db.addOrganisation, [sharedKeys.organisations])
export const useRemoveOrganisation = () =>
  useSharedMutation(db.removeOrganisation, [sharedKeys.organisations])
export const useAddDeployment = () => useSharedMutation(db.addDeployment, [sharedKeys.deployments])
export const useAddRealm = () => useSharedMutation(db.addRealm, [sharedKeys.realms])
export const useAddApplication = () =>
  useSharedMutation(db.addApplication, [sharedKeys.applications])
export const useAddUser = () => useSharedMutation(db.addUser, [sharedKeys.users])
export const useSetMemberRole = () =>
  useSharedMutation(
    (v: { email: string; role: string }) => db.setMemberRole(v.email, v.role),
    [sharedKeys.members]
  )
export const useSetSupportWaiting = () =>
  useSharedMutation(
    (v: { organisation: string; count: number }) => db.setSupportWaiting(v.organisation, v.count),
    [sharedKeys.all]
  )
