import { useEffect } from 'react'
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query'

import { toOffers } from '@/domain/offers/adapters/offer'
import { toDataPlane } from '@/domain/shared/adapters/dataplane'
import { toDeployment, toDeployments } from '@/domain/shared/adapters/deployment'
import { toMember } from '@/domain/shared/adapters/member'
import { toOrganisation, toOrganisationDetail } from '@/domain/shared/adapters/organisation'
import { toPermissionMask, type RawMask } from '@/domain/shared/adapters/permissions'
import { toRealms } from '@/domain/shared/adapters/realm'
import type {
  DataPlane,
  Deployment,
  Member,
  Organisation,
  OrganisationDetail,
  Realm,
} from '@/domain/shared/types'
import { useRoute, isSpaceRoute } from '@/lib/nav'

import { createApi, isApiError } from './http'
import * as db from './mock/shared.db'
import { queryClient } from './query-client'
import { sharedKeys } from './shared.keys'
import { readWithMasks } from './shared.masked'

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
      const response = await readWithMasks<{ data: { permissions: RawMask } }>({
        path: '/organisations/{organisation_id}/permissions',
        params: { organisation_id: orgId },
        signal,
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
  const deployments = useDeployments()
  const running = (deployments.data ?? []).filter((d) => d.status === 'ok')
  const lists = useQueries({
    queries: running.map((d) => ({
      queryKey: sharedKeys.deploymentRealms(d.id),
      queryFn: ({ signal }: { signal: AbortSignal }) => listDeploymentRealms(d.orgId, d.id, signal),
    })),
    combine: combineLists<Realm>,
  })
  return {
    data: deployments.data && lists.data ? lists.data : undefined,
    isLoading: deployments.isLoading || lists.isLoading,
    error: deployments.error ?? lists.error,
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

export const useSelectableOffers = () =>
  useQuery({
    queryKey: sharedKeys.selectableOffers,
    queryFn: async ({ signal }) => toOffers((await createApi(signal).get('/offers')).data),
  })

export const useAddDeployment = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (v: NewDeployment): Promise<Deployment | null> => {
      const version = v.version?.trim()
      if (!version) throw new Error('The latest release is not loaded yet')
      const response = await createApi().post('/organisations/{organisation_id}/deployments', {
        path: { organisation_id: v.orgId },
        body: {
          name: v.name,
          kind: 'ferriskey',
          version,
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
    mutationFn: async (v: { orgId: string; userId: string; roleIds: string[] }) => {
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
      client.invalidateQueries({ queryKey: sharedKeys.orgMembers(v.orgId) }),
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
