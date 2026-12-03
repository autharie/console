import { useEffect } from 'react'
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query'

import { toDataPlane } from '@/domain/shared/adapters/dataplane'
import { toDeployment, toDeployments } from '@/domain/shared/adapters/deployment'
import { toMember } from '@/domain/shared/adapters/member'
import { toOrganisation, toOrganisationDetail } from '@/domain/shared/adapters/organisation'
import { toPermissionMask } from '@/domain/shared/adapters/permissions'
import { toRealms } from '@/domain/shared/adapters/realm'
import type {
  DataPlane,
  Deployment,
  Endpoint,
  Member,
  Organisation,
  OrganisationDetail,
  Realm,
  Tenant,
  User,
} from '@/domain/shared/types'
import { useRoute, isSpaceRoute } from '@/lib/nav'

import { createApi, isApiError } from './http'
import * as db from './mock/shared.db'
import { queryClient } from './query-client'
import { sharedKeys } from './shared.keys'

export { sharedKeys } from './shared.keys'

type Listed<T> = { data: T[] | undefined; isLoading: boolean; error: Error | null }

const combineLists = <T>(results: UseQueryResult<T[]>[]): Listed<T> => ({
  data: results.every((r) => r.data) ? results.flatMap((r) => r.data ?? []) : undefined,
  isLoading: results.some((r) => r.isLoading),
  error: results.find((r) => r.error)?.error ?? null,
})

const SETTLING_POLL_MS = 5000

export async function listOrganisations(signal?: AbortSignal): Promise<Organisation[]> {
  const response = await createApi(signal).get('/users/@me/organisations')
  return [...response.data.map(toOrganisation), ...db.mockOrganisations()]
}

export const ensureOrganisations = () =>
  queryClient.fetchQuery({ queryKey: sharedKeys.organisations, queryFn: () => listOrganisations() })

async function getOrganisation(orgId: string, signal?: AbortSignal): Promise<OrganisationDetail> {
  const response = await createApi(signal).get('/organisations/{organisation_id}', {
    path: { organisation_id: orgId },
  })
  return toOrganisationDetail(response.data)
}

export async function listOrgDeployments(
  orgId: string,
  signal?: AbortSignal
): Promise<Deployment[]> {
  const response = await createApi(signal).get('/organisations/{organisation_id}/deployments', {
    path: { organisation_id: orgId },
  })
  return toDeployments(response.data)
}

const isDegradable = (error: unknown) =>
  isApiError(error) && (error.status === 403 || error.status === 409)

async function listDeploymentRealms(
  orgId: string,
  deploymentId: string,
  signal?: AbortSignal
): Promise<Realm[]> {
  try {
    const response = await createApi(signal).get(
      '/organisations/{organisation_id}/deployments/{deployment_id}/branding/realms',
      { path: { organisation_id: orgId, deployment_id: deploymentId } }
    )
    return toRealms(deploymentId, response.data)
  } catch (error) {
    if (isDegradable(error)) return []
    throw error
  }
}

async function listApiDataPlanes(signal?: AbortSignal): Promise<DataPlane[]> {
  try {
    const response = await createApi(signal).get('/dataplanes')
    const now = Date.now()
    return response.data.map((plane) => toDataPlane(plane, now))
  } catch (error) {
    if (isApiError(error) && error.status === 403) return []
    throw error
  }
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
  return useQuery({
    queryKey: sharedKeys.organisations,
    queryFn: ({ signal }) => listOrganisations(signal),
  })
}

export const useOrganisation = (orgId: string) =>
  useQuery({
    queryKey: sharedKeys.organisation(orgId),
    queryFn: ({ signal }) => getOrganisation(orgId, signal),
    enabled: Boolean(orgId),
  })

export const useMyPermissions = (orgId: string) =>
  useQuery({
    queryKey: sharedKeys.permissions(orgId),
    queryFn: async ({ signal }) => {
      const response = await createApi(signal).get('/organisations/{organisation_id}/permissions', {
        path: { organisation_id: orgId },
      })
      return toPermissionMask(response.data.permissions)
    },
    enabled: Boolean(orgId),
  })

export const useCloudProviders = () =>
  useQuery({
    queryKey: sharedKeys.cloudProviders,
    queryFn: async ({ signal }) => (await createApi(signal).get('/cloud-providers')).data,
  })

export const useDeployments = () => {
  const organisations = useOrganisations()
  const lists = useQueries({
    queries: (organisations.data ?? []).map((organisation) => ({
      queryKey: sharedKeys.orgDeployments(organisation.id),
      queryFn: ({ signal }: { signal: AbortSignal }) => listOrgDeployments(organisation.id, signal),
      refetchInterval: (query: { state: { data: Deployment[] | undefined } }) =>
        query.state.data?.some((d) => d.status === 'in') ? SETTLING_POLL_MS : false,
    })),
    combine: combineLists<Deployment>,
  })
  return {
    data: organisations.data ? lists.data : undefined,
    isLoading: organisations.isLoading || lists.isLoading,
    error: organisations.error ?? lists.error,
  }
}

export const useFleetDeployments = () => {
  const client = useQueryClient()
  useEffect(
    () =>
      db.subscribe((changed) => {
        if (changed === 'deployments')
          void client.invalidateQueries({ queryKey: sharedKeys.fleetDeployments })
      }),
    [client]
  )
  return useQuery({ queryKey: sharedKeys.fleetDeployments, queryFn: db.listFleetDeployments })
}

export const useRealms = () => {
  const client = useQueryClient()
  useEffect(
    () =>
      db.subscribe((changed) => {
        if (changed === 'realms') void client.invalidateQueries({ queryKey: sharedKeys.mockRealms })
      }),
    [client]
  )
  const deployments = useDeployments()
  const running = (deployments.data ?? []).filter((d) => d.status === 'ok')
  const lists = useQueries({
    queries: running.map((d) => ({
      queryKey: sharedKeys.deploymentRealms(d.id),
      queryFn: ({ signal }: { signal: AbortSignal }) => listDeploymentRealms(d.orgId, d.id, signal),
    })),
    combine: combineLists<Realm>,
  })
  const created = useQuery({ queryKey: sharedKeys.mockRealms, queryFn: db.listMockRealms })
  return {
    data:
      deployments.data && created.data && lists.data ? [...lists.data, ...created.data] : undefined,
    isLoading: deployments.isLoading || lists.isLoading || created.isLoading,
    error: deployments.error ?? lists.error ?? created.error,
  }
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

export const useMembers = (orgId?: string) => {
  const route = useRoute()
  const id = orgId ?? (isSpaceRoute(route) ? route.orgId : '')
  const client = useQueryClient()
  return useQuery({
    queryKey: sharedKeys.orgMembers(id),
    queryFn: async ({ signal }): Promise<Member[]> => {
      const [members, organisation] = await Promise.all([
        createApi(signal).get('/organisations/{organisation_id}/members', {
          path: { organisation_id: id },
        }),
        client.fetchQuery({
          queryKey: sharedKeys.organisation(id),
          queryFn: () => getOrganisation(id, signal),
        }),
      ])
      return members.data.map((member) => toMember(member, organisation.ownerId))
    },
    enabled: Boolean(id),
  })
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
  return useQuery({
    queryKey: sharedKeys.dataPlanes,
    queryFn: async ({ signal }) => [...(await listApiDataPlanes(signal)), ...db.mockDataPlanes()],
  })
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

type NewOrganisation = Pick<Organisation, 'name'> & Partial<Organisation>

export const useAddOrganisation = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (v: NewOrganisation): Promise<Organisation> => {
      const response = await createApi().post('/organisations', { body: { name: v.name } })
      return toOrganisation(response.data)
    },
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

type NewDeployment = Pick<Deployment, 'orgId' | 'name'> &
  Partial<Deployment> & { tier?: string; offer?: string; environment?: string }

export const useAddDeployment = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (v: NewDeployment): Promise<Deployment | null> => {
      const response = await createApi().post('/organisations/{organisation_id}/deployments', {
        path: { organisation_id: v.orgId },
        body: {
          name: v.name,
          kind: 'ferriskey',
          version: v.version ?? '',
          environment: v.environment ?? 'production',
          offer: v.offer ?? 'free',
          tier: v.tier ?? null,
        },
      })
      return toDeployment(response.data)
    },
    onSuccess: (_created, v) =>
      client.invalidateQueries({ queryKey: sharedKeys.orgDeployments(v.orgId) }),
  })
}

export const useUpdateDeployment = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (v: {
      orgId: string
      id: string
      patch: { name?: string; logShipping?: boolean }
    }): Promise<Deployment | null> => {
      const response = await createApi().patch(
        '/organisations/{organisation_id}/deployments/{deployment_id}',
        {
          path: { organisation_id: v.orgId, deployment_id: v.id },
          body: { name: v.patch.name, log_shipping_enabled: v.patch.logShipping },
        }
      )
      return toDeployment(response.data)
    },
    onSuccess: (_updated, v) =>
      client.invalidateQueries({ queryKey: sharedKeys.orgDeployments(v.orgId) }),
  })
}

export const useRemoveDeployment = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { orgId: string; id: string }) =>
      createApi().delete('/organisations/{organisation_id}/deployments/{deployment_id}', {
        path: { organisation_id: v.orgId, deployment_id: v.id },
      }),
    onSuccess: (_removed, v) =>
      Promise.all([
        client.invalidateQueries({ queryKey: sharedKeys.orgDeployments(v.orgId) }),
        client.invalidateQueries({ queryKey: sharedKeys.realms }),
      ]),
  })
}

export const useRetryDeployment = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.retryDeployment,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.fleetDeployments }),
  })
}

export const useMapStandardStorage = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.mapStandardStorage,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: sharedKeys.dataPlanes }),
        client.invalidateQueries({ queryKey: sharedKeys.fleetDeployments }),
      ]),
  })
}

export const useAddRealm = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.addRealm,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.mockRealms }),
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

type SetMemberRole =
  { orgId: string; userId: string; roleIds: string[] } | { email: string; role: string }

export const useSetMemberRole = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (v: SetMemberRole) => {
      if (!('userId' in v)) return null
      const response = await createApi().put(
        '/organisations/{organisation_id}/members/{user_id}/roles',
        {
          path: { organisation_id: v.orgId, user_id: v.userId },
          body: { roles: v.roleIds },
        }
      )
      return response.data
    },
    onSuccess: (_member, v) =>
      'orgId' in v
        ? client.invalidateQueries({ queryKey: sharedKeys.orgMembers(v.orgId) })
        : undefined,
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
