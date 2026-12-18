import { useEffect, useMemo } from 'react'
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'

import type { Schemas } from '@/api/api.client'
import {
  collectAll,
  flattenPages,
  hasMorePages,
  needsNextPage,
  pagedTotal,
} from '@/domain/platform/adapters/cursor'
import {
  fleetCounts,
  toPlacedDeployments,
  toFleetVersions,
  toPlatformDeployments,
} from '@/domain/platform/adapters/deployment'
import { countByOrganisation } from '@/domain/platform/adapters/access'
import { toBuildRequest, type BuildValues } from '@/domain/platform/adapters/build'
import { canRemovePlane, refinePlane } from '@/domain/platform/adapters/dataplane'
import {
  applyDefault,
  applyOverride,
  overrideBody,
  toFlags,
  type TenantFeatures,
} from '@/domain/platform/adapters/feature'
import { changedLimits, parseLimit, toLimitRows } from '@/domain/platform/adapters/limits'
import { toLocations } from '@/domain/platform/adapters/location'
import { toOffers } from '@/domain/offers/adapters/offer'
import { toCadenceView } from '@/domain/platform/adapters/cadence'
import type { PlanValue } from '@/domain/platform/adapters/plan'
import type { CadenceValue } from '@/domain/shared/adapters/cadence'
import { toQuotaRows } from '@/domain/platform/adapters/quota'
import { offerWrites, toOfferSwitches } from '@/domain/platform/adapters/offer'
import { toExitView } from '@/domain/platform/adapters/exit-survey'
import { parseRevenue, type RevenueDays } from '@/domain/platform/adapters/revenue'
import { toReleases } from '@/domain/platform/adapters/release'
import { toSignal } from '@/domain/platform/adapters/signal'
import { toStaffAction, toTrailEntry } from '@/domain/platform/adapters/trail'
import { toTenant, toTenants } from '@/domain/platform/adapters/tenant'
import { allAlreadyRequested, toUpgradeRequests } from '@/domain/platform/adapters/upgrade'
import { toPlacedDeployment } from '@/domain/platform/adapters/deployment'
import { toDeploymentDetail } from '@/domain/platform/adapters/deployment-detail'
import { toDataPlane } from '@/domain/shared/adapters/dataplane'
import type { Flag, FlagValue, NewDataPlane, RegisteredCredential } from '@/domain/platform/types'
import type { DataPlane, Tenant } from '@/domain/shared/types'
import { getSession } from '@/store/session'

import { createApi, isApiError } from './http'
import * as sharedDb from './mock/shared.db'
import * as db from './mock/platform.db'
import { queryClient } from './query-client'
import { useFleetDeployments } from './shared.api'
import { sharedKeys } from './shared.keys'

export const platformKeys = {
  all: ['platform'] as const,
  rights: ['platform', 'rights'] as const,
  tenants: ['platform', 'tenants'] as const,
  tenant: (id: string) => ['platform', 'tenant', id] as const,
  estate: ['platform', 'estate'] as const,
  dataPlanes: ['platform', 'data-planes'] as const,
  dataPlaneDetails: ['platform', 'data-plane'] as const,
  dataPlane: (id: string) => ['platform', 'data-plane', id] as const,
  shapeOptionsAll: ['platform', 'shape-options'] as const,
  shapeOptions: (region: string) => ['platform', 'shape-options', region] as const,
  dataPlaneAccess: (id: string) => ['platform', 'data-plane', id, 'access'] as const,
  dataPlaneDeployments: (id: string) => ['platform', 'data-plane', id, 'deployments'] as const,
  releases: (kind: Schemas.DeploymentKind) => ['platform', 'releases', kind] as const,
  upgrades: ['platform', 'upgrades'] as const,
  dataplaneVersions: ['platform', 'dataplane-versions'] as const,
  flags: ['platform', 'flags'] as const,
  trail: ['platform', 'trail'] as const,
  staffActions: ['platform', 'staff-actions'] as const,
  signals: ['platform', 'signals'] as const,
  exitSurveys: ['platform', 'exit-surveys'] as const,
  revenue: (days: number) => ['platform', 'revenue', days] as const,
  offerCatalogue: ['platform', 'offer-catalogue'] as const,
  locations: ['platform', 'locations'] as const,
  offers: (tenantId: string) => ['platform', 'offers', tenantId] as const,
  limits: (tenantId: string) => ['platform', 'limits', tenantId] as const,
  quotas: (tenantId: string) => ['platform', 'quotas', tenantId] as const,
  cadence: (tenantId: string) => ['platform', 'billing-cadence', tenantId] as const,
  uptime: (deploymentId: string) => ['platform', 'uptime', deploymentId] as const,
  downtime: (deploymentId: string, days: number) =>
    ['platform', 'downtime', deploymentId, days] as const,
}

const PAGE_LIMIT = 200
const PLACED_LIMIT = 200
const TRAIL_PAGE_LIMIT = 50
const SIGNALS_LIMIT = 100
const STAFF_ACTIONS_LIMIT = 3
const TENANT_FETCH_CONCURRENCY = 8

const isForbidden = (error: unknown) => isApiError(error) && error.status === 403
const isMissing = (error: unknown) => isApiError(error) && error.status === 404

async function orEmpty<T>(run: () => Promise<T>, empty: T): Promise<T> {
  try {
    return await run()
  } catch (error) {
    if (isForbidden(error)) return empty
    throw error
  }
}

export const readCached = <T>(key: readonly unknown[]): T | undefined =>
  queryClient.getQueryData<T>(key)

type PlanesData = {
  planes: DataPlane[]
  allocations: Record<string, Schemas.DataPlaneAllocation>
}

const EMPTY_PLANES: PlanesData = { planes: [], allocations: {} }

const fetchTenants = (signal?: AbortSignal): Promise<Tenant[]> =>
  orEmpty(
    async () =>
      toTenants(
        await collectAll(
          async (cursor) =>
            await createApi(signal).get('/platform/organisations', {
              query: { limit: PAGE_LIMIT, cursor },
            })
        )
      ),
    []
  )

const fetchEstate = (signal?: AbortSignal): Promise<Schemas.EstateDeployment[]> =>
  orEmpty(
    () =>
      collectAll(
        async (cursor) =>
          await createApi(signal).get('/platform/deployments', {
            query: { limit: PAGE_LIMIT, cursor },
          })
      ),
    []
  )

async function fetchPlanes(signal?: AbortSignal): Promise<PlanesData> {
  const loaded = await orEmpty(async () => {
    const response = await createApi(signal).get('/dataplanes')
    const now = Date.now()
    return {
      planes: response.data.map((plane) => toDataPlane(plane, now)),
      allocations: Object.fromEntries(response.data.map((plane) => [plane.id, plane.allocation])),
    }
  }, EMPTY_PLANES)
  return { ...loaded, planes: [...loaded.planes, ...sharedDb.mockDataPlanes()] }
}

async function fetchTenantFeatures(
  tenants: ReadonlyArray<Tenant>,
  signal?: AbortSignal
): Promise<TenantFeatures[]> {
  const out: TenantFeatures[] = []
  const failures: string[] = []
  for (let i = 0; i < tenants.length; i += TENANT_FETCH_CONCURRENCY) {
    const batch = tenants.slice(i, i + TENANT_FETCH_CONCURRENCY)
    const done = await Promise.all(
      batch.map(async (tenant) => {
        try {
          const response = await createApi(signal).get(
            '/platform/organisations/{organisation_id}/features',
            { path: { organisation_id: tenant.id } }
          )
          return { tenantId: tenant.id, views: response.data }
        } catch (error) {
          signal?.throwIfAborted()
          failures.push(`${tenant.name}: ${error instanceof Error ? error.message : 'failed'}`)
          return { tenantId: tenant.id, views: [] }
        }
      })
    )
    out.push(...done)
  }
  if (failures.length) {
    const more = failures.length > 1 ? ` (+${failures.length - 1} more)` : ''
    throw new Error(`Flag overrides could not be loaded for ${failures[0]}${more}`)
  }
  return out
}

export const usePlatformRights = () =>
  useQuery({
    queryKey: platformKeys.rights,
    queryFn: ({ signal }) =>
      orEmpty<Schemas.PlatformRight[]>(
        async () => (await createApi(signal).get('/platform/rights')).data,
        []
      ),
  })

export const useCanOperateFleet = () => usePlatformRights().data?.includes('operate_fleet') ?? false

export const useCanActOnTenant = () => usePlatformRights().data?.includes('act_on_tenant') ?? false

export const usePlatformTenants = () =>
  useQuery({ queryKey: platformKeys.tenants, queryFn: ({ signal }) => fetchTenants(signal) })

export const useTenant = (id: string) =>
  useQuery({
    queryKey: platformKeys.tenant(id),
    enabled: Boolean(id),
    queryFn: async ({ signal }): Promise<Tenant | null> => {
      try {
        const response = await createApi(signal).get('/platform/organisations/{organisation_id}', {
          path: { organisation_id: id },
        })
        return toTenant(response.data)
      } catch (error) {
        if (isForbidden(error) || isMissing(error)) return null
        throw error
      }
    },
  })

const useEstate = () =>
  useQuery({ queryKey: platformKeys.estate, queryFn: ({ signal }) => fetchEstate(signal) })

const usePlanes = () => {
  const client = useQueryClient()
  useEffect(
    () =>
      sharedDb.subscribe((changed) => {
        if (changed === 'dataPlanes')
          void client.invalidateQueries({ queryKey: platformKeys.dataPlanes })
      }),
    [client]
  )
  return useQuery({
    queryKey: platformKeys.dataPlanes,
    queryFn: ({ signal }) => fetchPlanes(signal),
  })
}

const planeNamer = (planes: PlanesData | undefined) => {
  const names = new Map((planes?.planes ?? []).map((plane) => [plane.id, plane.name]))
  return (id: string | null | undefined) => (id ? (names.get(id) ?? id.slice(0, 8)) : '—')
}

const firstError = (...errors: Array<Error | null>) => errors.find(Boolean) ?? null

export function usePlatformDeployments() {
  const estate = useEstate()
  const planes = usePlanes()
  const tenants = usePlatformTenants()
  const data = useMemo(() => {
    if (!estate.data || !planes.data || !tenants.data) return undefined
    const plans = new Map(tenants.data.map((t) => [t.id, t.plan]))
    return toPlatformDeployments(estate.data, {
      planeName: planeNamer(planes.data),
      planOf: (id) => plans.get(id) ?? '—',
    })
  }, [estate.data, planes.data, tenants.data])
  return {
    data,
    isLoading: estate.isLoading || planes.isLoading || tenants.isLoading,
    error: firstError(estate.error, planes.error, tenants.error),
    refetch: () => Promise.all([estate.refetch(), planes.refetch(), tenants.refetch()]),
  }
}

export function usePlatformDeployment(deploymentId: string) {
  const estate = useEstate()
  const planes = usePlanes()
  const data = useMemo(() => {
    if (!estate.data || !planes.data) return undefined
    const row = estate.data.find((r) => r.deployment.id === deploymentId)
    return row ? toDeploymentDetail(row, { planeName: planeNamer(planes.data) }) : null
  }, [estate.data, planes.data, deploymentId])
  return {
    data,
    isLoading: estate.isLoading || planes.isLoading,
    error: firstError(estate.error, planes.error),
    refetch: () => Promise.all([estate.refetch(), planes.refetch()]),
  }
}

export function usePlatformDataPlanes() {
  const planes = usePlanes()
  const estate = useEstate()
  const tenants = usePlatformTenants()
  const data = useMemo<DataPlane[] | undefined>(() => {
    if (!planes.data || !estate.data) return undefined
    const names = new Map((tenants.data ?? []).map((t) => [t.id, t.name]))
    const { allocations } = planes.data
    return planes.data.planes.map((plane) =>
      plane.id in allocations
        ? refinePlane(plane, allocations[plane.id], estate.data, names)
        : plane
    )
  }, [planes.data, estate.data, tenants.data])
  return {
    data,
    isLoading: planes.isLoading || estate.isLoading,
    error: firstError(planes.error, estate.error),
    refetch: () => Promise.all([planes.refetch(), estate.refetch()]),
  }
}

export const useShapeOptions = (region: string) =>
  useQuery({
    queryKey: platformKeys.shapeOptions(region),
    enabled: region !== '',
    retry: false,
    queryFn: async ({ signal }) =>
      (await createApi(signal).get('/platform/dataplanes/shape-options', { query: { region } }))
        .data,
  })

export const useDataPlaneAccess = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: platformKeys.dataPlaneAccess(id),
    enabled: enabled && id !== '',
    queryFn: ({ signal }) =>
      createApi(signal).get('/platform/dataplanes/{dataplane_id}/organisations', {
        path: { dataplane_id: id },
      }),
  })

export const useHostedCounts = (id: string) =>
  useQuery({
    queryKey: platformKeys.dataPlaneDeployments(id),
    enabled: id !== '',
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get('/dataplanes/{dataplane_id}/deployments', {
          path: { dataplane_id: id },
          query: { limit: PLACED_LIMIT },
        })
      ).data,
    select: (deployments) =>
      countByOrganisation(deployments, (deployment) => toPlacedDeployment(deployment, '') !== null),
  })

export function usePlatformDataPlane(dataPlaneId: string) {
  const planes = usePlanes()
  const estate = useEstate()
  const tenants = usePlatformTenants()
  const isApi = Boolean(planes.data && dataPlaneId in planes.data.allocations)
  const detail = useQuery({
    queryKey: platformKeys.dataPlane(dataPlaneId),
    enabled: isApi,
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get('/dataplanes/{dataplane_id}', {
          path: { dataplane_id: dataPlaneId },
        })
      ).data,
  })
  const data = useMemo(() => {
    if (!planes.data) return undefined
    if (!isApi) {
      const plane = planes.data.planes.find((p) => p.id === dataPlaneId)
      return plane ? { plane, removable: false } : null
    }
    if (!detail.data || !estate.data) return undefined
    const names = new Map((tenants.data ?? []).map((t) => [t.id, t.name]))
    return {
      plane: refinePlane(
        toDataPlane(detail.data, Date.now()),
        detail.data.allocation,
        estate.data,
        names
      ),
      removable: canRemovePlane(detail.data.status),
    }
  }, [planes.data, isApi, detail.data, estate.data, tenants.data, dataPlaneId])
  return {
    data,
    isLoading: planes.isLoading || (isApi && (detail.isLoading || estate.isLoading)),
    error: firstError(planes.error, detail.error, estate.error),
    refetch: () => Promise.all([planes.refetch(), detail.refetch(), estate.refetch()]),
  }
}

export function usePlacedDeployments(dataPlaneId: string) {
  const planes = usePlanes()
  const tenants = usePlatformTenants()
  const fleet = useFleetDeployments()
  const isApi = Boolean(planes.data && dataPlaneId in planes.data.allocations)
  const placed = useQuery({
    queryKey: platformKeys.dataPlaneDeployments(dataPlaneId),
    enabled: isApi,
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get('/dataplanes/{dataplane_id}/deployments', {
          path: { dataplane_id: dataPlaneId },
          query: { limit: PLACED_LIMIT },
        })
      ).data,
  })
  const data = useMemo(() => {
    if (!planes.data) return undefined
    const names = new Map((tenants.data ?? []).map((t) => [t.id, t.name]))
    if (isApi) {
      return placed.data ? toPlacedDeployments(placed.data, (id) => names.get(id) ?? '') : undefined
    }
    const plane = planes.data.planes.find((p) => p.id === dataPlaneId)
    if (!plane || !fleet.data) return undefined
    return db.placedFromFleet(fleet.data, plane.name, (id) => names.get(id) ?? '')
  }, [planes.data, isApi, placed.data, fleet.data, tenants.data, dataPlaneId])
  return {
    data,
    isLoading: planes.isLoading || (isApi && placed.isLoading),
    error: firstError(planes.error, placed.error),
    refetch: () => Promise.all([planes.refetch(), placed.refetch()]),
  }
}

export const usePlatformReleases = (kind: Schemas.DeploymentKind) =>
  useQuery({
    queryKey: platformKeys.releases(kind),
    queryFn: ({ signal }) =>
      orEmpty(
        async () =>
          toReleases(
            (await createApi(signal).get('/releases/operator/{kind}', { path: { kind } })).data
          ),
        []
      ),
  })

export const useExitSurveySummary = () =>
  useQuery({
    queryKey: platformKeys.exitSurveys,
    queryFn: async ({ signal }) =>
      toExitView((await createApi(signal).get('/platform/exit-surveys')).data),
  })

export const useRevenue = (days: RevenueDays) =>
  useQuery({
    queryKey: platformKeys.revenue(days),
    queryFn: async ({ signal }) =>
      parseRevenue(await createApi(signal).get('/platform/revenue', { query: { days } })),
  })

export function useUpgradeRequests() {
  const upgrades = useQuery({
    queryKey: platformKeys.upgrades,
    queryFn: ({ signal }) =>
      orEmpty(async () => (await createApi(signal).get('/platform/dataplanes/upgrades')).data, []),
  })
  const planes = usePlanes()
  const data = useMemo(
    () =>
      upgrades.data && planes.data
        ? toUpgradeRequests(upgrades.data, planeNamer(planes.data) as (id: string) => string)
        : undefined,
    [upgrades.data, planes.data]
  )
  return {
    data,
    isLoading: upgrades.isLoading || planes.isLoading,
    error: firstError(upgrades.error, planes.error),
    refetch: () => Promise.all([upgrades.refetch(), planes.refetch()]),
  }
}

const DATAPLANE_VERSIONS_STALE_MS = 5 * 60_000

export function useDataplaneVersions() {
  return useQuery({
    queryKey: platformKeys.dataplaneVersions,
    queryFn: ({ signal }) => createApi(signal).get('/platform/dataplanes/versions'),
    staleTime: DATAPLANE_VERSIONS_STALE_MS,
    retry: false,
  })
}

export function useFlags() {
  const client = useQueryClient()
  const api = useQuery({
    queryKey: platformKeys.flags,
    queryFn: ({ signal }) =>
      orEmpty(async () => {
        const [features, tenants] = await Promise.all([
          createApi(signal).get('/platform/features'),
          client.fetchQuery({
            queryKey: platformKeys.tenants,
            queryFn: () => fetchTenants(signal),
          }),
        ])
        return toFlags(features.data, await fetchTenantFeatures(tenants, signal))
      }, []),
  })
  return api
}

export function useTrail(page: number, pageSize: number) {
  const planes = usePlanes()
  const query = useInfiniteQuery({
    queryKey: platformKeys.trail,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      orEmpty(
        () =>
          createApi(signal).get('/platform/audit-log', {
            query: { limit: TRAIL_PAGE_LIMIT, cursor: pageParam },
          }),
        { data: [], next_cursor: null }
      ),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  })
  const pages = query.data?.pages ?? []
  const loaded = flattenPages(pages)
  const more = hasMorePages(pages)
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage && needsNextPage(page, pageSize, loaded.length, more))
      void fetchNextPage()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, page, pageSize, loaded.length, more])
  const data = useMemo(
    () =>
      query.data && planes.data
        ? flattenPages(query.data.pages).map((entry) =>
            toTrailEntry(entry, planeNamer(planes.data) as (id: string) => string)
          )
        : undefined,
    [query.data, planes.data]
  )
  return {
    data,
    total: pagedTotal(loaded.length, more),
    isLoading: query.isLoading || planes.isLoading,
    error: firstError(query.error, planes.error),
    refetch: () => Promise.all([query.refetch(), planes.refetch()]),
  }
}

export function useStaffActions() {
  const planes = usePlanes()
  const entries = useQuery({
    queryKey: platformKeys.staffActions,
    queryFn: ({ signal }) =>
      orEmpty(
        async () =>
          (
            await createApi(signal).get('/platform/audit-log', {
              query: { limit: STAFF_ACTIONS_LIMIT },
            })
          ).data,
        []
      ),
  })
  const data = useMemo(
    () =>
      entries.data && planes.data
        ? entries.data.map((entry) =>
            toStaffAction(entry, planeNamer(planes.data) as (id: string) => string)
          )
        : undefined,
    [entries.data, planes.data]
  )
  return {
    data,
    isLoading: entries.isLoading || planes.isLoading,
    error: firstError(entries.error, planes.error),
  }
}

export function useSignals() {
  const planes = usePlanes()
  const estate = useEstate()
  const signals = useQuery({
    queryKey: platformKeys.signals,
    queryFn: ({ signal }) =>
      orEmpty(
        async () =>
          (await createApi(signal).get('/platform/signals', { query: { limit: SIGNALS_LIMIT } }))
            .data,
        []
      ),
  })
  const data = useMemo(() => {
    if (!signals.data || !planes.data || !estate.data) return undefined
    const name = planeNamer(planes.data)
    const planeOfDeployment = new Map(
      estate.data.map((row) => [row.deployment.id, row.deployment.dataplane_id])
    )
    return signals.data.map((signal) =>
      toSignal(signal, (subject) => {
        if (subject.kind === 'dataplane') return name(subject.id)
        if (subject.kind === 'deployment') {
          const id = planeOfDeployment.get(subject.id)
          return id ? name(id) : ''
        }
        return ''
      })
    )
  }, [signals.data, planes.data, estate.data])
  return {
    data,
    isLoading: signals.isLoading || planes.isLoading || estate.isLoading,
    error: firstError(signals.error, planes.error, estate.error),
  }
}

export function useFleetOverview() {
  const deployments = usePlatformDeployments()
  const data = useMemo(
    () =>
      deployments.data
        ? { versions: toFleetVersions(deployments.data), counts: fleetCounts(deployments.data) }
        : undefined,
    [deployments.data]
  )
  return { data, isLoading: deployments.isLoading, error: deployments.error }
}

export const usePlatformOffers = () =>
  useQuery({
    queryKey: platformKeys.offerCatalogue,
    queryFn: async ({ signal }) => toOffers((await createApi(signal).get('/platform/offers')).data),
  })

export const useCreateOffer = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (body: Schemas.CreateOfferRequest) =>
      (await createApi().post('/platform/offers', { body })).data,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: platformKeys.offerCatalogue }),
        client.invalidateQueries({ queryKey: sharedKeys.selectableOffers }),
      ]),
  })
}

export const useUpdateOffer = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (v: { code: string; body: Schemas.UpdateOfferRequest }) =>
      (
        await createApi().put('/platform/offers/{code}', {
          path: { code: v.code },
          body: v.body,
        })
      ).data,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: platformKeys.offerCatalogue }),
        client.invalidateQueries({ queryKey: sharedKeys.selectableOffers }),
      ]),
  })
}

export const useDeleteOffer = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (code: string) => {
      await createApi().delete('/platform/offers/{code}', { path: { code } })
    },
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: platformKeys.offerCatalogue }),
        client.invalidateQueries({ queryKey: sharedKeys.selectableOffers }),
      ]),
  })
}

export const usePlatformLocations = () =>
  useQuery({
    queryKey: platformKeys.locations,
    queryFn: async ({ signal }) =>
      toLocations((await createApi(signal).get('/platform/locations')).data),
  })

const refreshLocations = (client: QueryClient) =>
  Promise.all([
    client.invalidateQueries({ queryKey: platformKeys.locations }),
    client.invalidateQueries({ queryKey: platformKeys.trail }),
    client.invalidateQueries({ queryKey: platformKeys.staffActions }),
  ])

export const useSetLocation = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (v: {
      provider: Schemas.Provider
      region: string
      body: Schemas.SetLocationRequest
    }) =>
      (
        await createApi().put('/platform/locations/{provider}/{region}', {
          path: { provider: v.provider, region: v.region },
          body: v.body,
        })
      ).data,
    onSuccess: () => refreshLocations(client),
  })
}

export const useDeleteLocation = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (v: { provider: Schemas.Provider; region: string }) => {
      await createApi().delete('/platform/locations/{provider}/{region}', {
        path: { provider: v.provider, region: v.region },
      })
    },
    onSuccess: () => refreshLocations(client),
  })
}

export const useTenantOffers = (tenantId: string) =>
  useQuery({
    queryKey: platformKeys.offers(tenantId),
    enabled: Boolean(tenantId),
    queryFn: ({ signal }) =>
      orEmpty(
        async () =>
          (
            await createApi(signal).get('/platform/organisations/{organisation_id}/offers', {
              path: { organisation_id: tenantId },
            })
          ).data,
        []
      ),
    select: toOfferSwitches,
  })

export const useTenantLimits = (tenantId: string) =>
  useQuery({
    queryKey: platformKeys.limits(tenantId),
    enabled: Boolean(tenantId),
    queryFn: ({ signal }) =>
      orEmpty(
        async () =>
          toLimitRows(
            (
              await createApi(signal).get(
                '/platform/organisations/{organisation_id}/organisation-quotas',
                { path: { organisation_id: tenantId } }
              )
            ).data
          ),
        []
      ),
  })

export const useTenantQuotas = (tenantId: string) =>
  useQuery({
    queryKey: platformKeys.quotas(tenantId),
    enabled: Boolean(tenantId),
    queryFn: ({ signal }) =>
      orEmpty(
        async () =>
          toQuotaRows(
            (
              await createApi(signal).get('/platform/organisations/{organisation_id}/quotas', {
                path: { organisation_id: tenantId },
              })
            ).data
          ),
        []
      ),
  })

export const useTenantCadence = (tenantId: string, enabled: boolean) =>
  useQuery({
    queryKey: platformKeys.cadence(tenantId),
    enabled: Boolean(tenantId) && enabled,
    queryFn: async ({ signal }) =>
      toCadenceView(
        await createApi(signal).get('/platform/organisations/{organisation_id}/billing-cadence', {
          path: { organisation_id: tenantId },
        })
      ),
  })

export const useDeploymentUptime = (deploymentId: string) =>
  useQuery({
    queryKey: platformKeys.uptime(deploymentId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get('/platform/deployments/{deployment_id}/uptime', {
          path: { deployment_id: deploymentId },
        })
      ).data,
  })

export const useDeploymentDowntime = (deploymentId: string, days: number) =>
  useQuery({
    queryKey: platformKeys.downtime(deploymentId, days),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get('/platform/deployments/{deployment_id}/downtime', {
          path: { deployment_id: deploymentId },
          query: { days },
        })
      ).data.intervals,
  })

const refresh = async (...keys: ReadonlyArray<readonly unknown[]>) => {
  await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
}

const isApiPlane = (id: string) => {
  const planes = readCached<PlanesData>(platformKeys.dataPlanes)
  return Boolean(planes && id in planes.allocations)
}

export const cachedPlane = (id: string): DataPlane | undefined =>
  readCached<PlanesData>(platformKeys.dataPlanes)?.planes.find((plane) => plane.id === id)

export const cachedTenant = (id: string): Tenant | undefined =>
  readCached<Tenant[]>(platformKeys.tenants)?.find((tenant) => tenant.id === id) ??
  readCached<Tenant | null>(platformKeys.tenant(id)) ??
  undefined

const refreshPlanes = () =>
  refresh(
    platformKeys.dataPlanes,
    platformKeys.dataPlaneDetails,
    platformKeys.shapeOptionsAll,
    platformKeys.estate,
    platformKeys.trail,
    platformKeys.staffActions,
    platformKeys.signals,
    platformKeys.locations,
    sharedKeys.dataPlanes
  )

async function setService(id: string, service: Schemas.ServiceIntent) {
  await createApi().put('/dataplanes/{dataplane_id}/service', {
    path: { dataplane_id: id },
    body: { service },
  })
  await refreshPlanes()
}

export type LimitsSaved = {
  saved: string[]
  failed: Array<{ key: string; message: string }>
}

const toCredential = (response: Schemas.RegisteredDataPlaneResponse): RegisteredCredential => ({
  clientId: response.herald_client_id ?? '',
  secret: response.herald_secret ?? '',
})

export const platformActions = {
  actOnBehalf: (tenant: Tenant) => {
    getSession().setBehalf({ name: tenant.name, organisationId: tenant.id })
    return tenant.id
  },
  setOffer: async (tenantId: string, index: number, on: boolean) => {
    const views = readCached<Schemas.TenantOfferView[]>(platformKeys.offers(tenantId)) ?? []
    for (const write of offerWrites(views, index, on)) {
      await createApi().put('/platform/organisations/{organisation_id}/offers/{offer}', {
        path: { organisation_id: tenantId, offer: write.offer },
        body: { open: write.open },
      })
    }
    await refresh(platformKeys.offers(tenantId))
  },
  drain: async (id: string) => {
    if (isApiPlane(id)) await setService(id, 'draining')
    else await sharedDb.setDataPlaneDraining(id, true)
  },
  undrain: async (id: string) => {
    if (isApiPlane(id)) await setService(id, 'in_service')
    else await sharedDb.setDataPlaneDraining(id, false)
  },
  removeDataPlane: async (id: string) => {
    await createApi().delete('/dataplanes/{dataplane_id}', { path: { dataplane_id: id } })
    queryClient.removeQueries({ queryKey: platformKeys.dataPlane(id) })
    await refreshPlanes()
  },
  registerDataPlane: async (input: NewDataPlane): Promise<RegisteredCredential> => {
    const dedicated = Boolean(input.organisationId)
    const response = await createApi().post('/dataplanes', {
      body: {
        mode: dedicated ? 'dedicated' : 'shared',
        organisation_id: dedicated ? input.organisationId : null,
        region: input.region,
        capacity: {
          cpu_millis: Math.round(input.cpuCores * 1000),
          memory_mib: Math.round(input.memoryGib * 1024),
          storage_gib: Math.round(input.storageGib),
          max_deployments: input.maxDeployments,
        },
      },
    })
    await refreshPlanes()
    return toCredential(response)
  },
  buildDataPlane: async (values: BuildValues): Promise<void> => {
    try {
      await createApi().post('/platform/dataplanes', { body: toBuildRequest(values) })
    } catch (error) {
      await refresh(platformKeys.locations)
      throw error
    }
    await refreshPlanes()
  },
  reshapeDataPlane: async (id: string, shape: Schemas.ClusterShape): Promise<void> => {
    await createApi().put('/platform/dataplanes/{dataplane_id}/shape', {
      path: { dataplane_id: id },
      body: shape,
    })
    await refreshPlanes()
  },
  setAllowedOrganisations: async (
    id: string,
    organisationIds: ReadonlyArray<string>
  ): Promise<void> => {
    await createApi().put('/platform/dataplanes/{dataplane_id}/organisations', {
      path: { dataplane_id: id },
      body: { organisation_ids: [...organisationIds] },
    })
    await refresh(
      platformKeys.dataPlaneAccess(id),
      platformKeys.dataPlane(id),
      platformKeys.dataPlanes,
      platformKeys.trail
    )
  },
  reissueCredential: async (id: string): Promise<RegisteredCredential> => {
    const response = await createApi().post('/dataplanes/{dataplane_id}/credential', {
      path: { dataplane_id: id },
    })
    await refresh(platformKeys.trail, platformKeys.staffActions)
    return toCredential(response)
  },
  requestUpgrade: async (target: 'all' | string, version: string): Promise<boolean> => {
    const planes = readCached<PlanesData>(platformKeys.dataPlanes)
    const ids =
      target === 'all'
        ? ('all' as const)
        : (planes?.planes.filter((p) => p.name === target && p.id in planes.allocations) ?? []).map(
            (p) => p.id
          )
    const response = await createApi().post('/platform/dataplanes/upgrade', {
      body: {
        target_version: version,
        dataplane_ids: ids,
        components: 'all',
        strategy: 'rolling',
        max_unavailable: 1,
      },
    })
    await refresh(platformKeys.upgrades)
    return allAlreadyRequested(response.data)
  },
  publishRelease: async (kind: Schemas.DeploymentKind, request: Schemas.PublishReleaseRequest) => {
    try {
      await createApi().post('/releases/operator/{kind}', { path: { kind }, body: request })
    } finally {
      await refresh(platformKeys.releases(kind))
    }
  },
  moveRelease: async (
    kind: Schemas.DeploymentKind,
    version: string,
    status: Schemas.ReleaseStatus
  ) => {
    try {
      await createApi().put('/releases/operator/{kind}/{version}/status', {
        path: { kind, version },
        body: { status },
      })
    } finally {
      await refresh(platformKeys.releases(kind))
    }
  },
  offerReleaseToEveryone: async (kind: Schemas.DeploymentKind, version: string) => {
    try {
      await createApi().put('/releases/operator/{kind}/{version}/rollout', {
        path: { kind, version },
        body: { percentage: 100, plans: null, pilot_organisations: [] },
      })
    } finally {
      await refresh(platformKeys.releases(kind))
    }
  },
  setFlagValue: async (key: string, tenantId: string, value: FlagValue) => {
    const response = await createApi().put(
      '/platform/organisations/{organisation_id}/features/{key}',
      { path: { organisation_id: tenantId, key }, body: overrideBody(value) }
    )
    queryClient.setQueryData<Flag[]>(platformKeys.flags, (flags) =>
      flags ? applyOverride(flags, key, tenantId, response.data.override) : flags
    )
  },
  assignFlag: async (
    key: string,
    tenantIds: string[],
    value: 'on' | 'off'
  ): Promise<{ failed: number; message: string }> => {
    const results = await Promise.allSettled(
      tenantIds.map(async (tenantId) => {
        const response = await createApi().put(
          '/platform/organisations/{organisation_id}/features/{key}',
          { path: { organisation_id: tenantId, key }, body: overrideBody(value) }
        )
        queryClient.setQueryData<Flag[]>(platformKeys.flags, (flags) =>
          flags ? applyOverride(flags, key, tenantId, response.data.override) : flags
        )
      })
    )
    const failures = results.flatMap((r) => (r.status === 'rejected' ? [r.reason as unknown] : []))
    const first = failures[0]
    return {
      failed: failures.length,
      message: first instanceof Error ? first.message : '',
    }
  },
  toggleFlagDefault: async (key: string) => {
    const current = readCached<Flag[]>(platformKeys.flags)?.find((flag) => flag.key === key)
    const response = await createApi().put('/platform/features/{key}', {
      path: { key },
      body: { enabled_by_default: !current?.defaultOn },
    })
    queryClient.setQueryData<Flag[]>(platformKeys.flags, (flags) =>
      flags ? applyDefault(flags, key, response.data.enabled_by_default) : flags
    )
    await refresh(platformKeys.trail, platformKeys.staffActions)
  },
  saveLimits: async (tenantId: string, values: Record<string, string>): Promise<LimitsSaved> => {
    const rows = readCached<ReturnType<typeof toLimitRows>>(platformKeys.limits(tenantId)) ?? []
    const writes = changedLimits(rows, values).flatMap((key) =>
      key === 'agents' ? [] : [{ key, parsed: parseLimit(values[key] ?? '') }]
    )
    if (writes.some((w) => !w.parsed.ok)) throw new Error('Enter a whole number, or "unlimited"')
    const saved: string[] = []
    const failed: Array<{ key: string; message: string }> = []
    try {
      for (const { key, parsed } of writes) {
        if (!parsed.ok) continue
        try {
          await createApi().put(
            '/platform/organisations/{organisation_id}/organisation-quotas/{kind}',
            {
              path: { organisation_id: tenantId, kind: key },
              body: { quota: parsed.quota },
            }
          )
          saved.push(key)
        } catch (error) {
          failed.push({ key, message: error instanceof Error ? error.message : 'Request failed' })
        }
      }
    } finally {
      await refresh(platformKeys.limits(tenantId), platformKeys.tenants, platformKeys.trail)
    }
    return { saved, failed }
  },
  setQuota: async (tenantId: string, kind: Schemas.QuotaKind, raw: string) => {
    const parsed = parseLimit(raw)
    if (!parsed.ok) throw new Error('Enter a whole number, or "unlimited"')
    try {
      await createApi().put('/platform/organisations/{organisation_id}/quotas/{kind}', {
        path: { organisation_id: tenantId, kind },
        body: { quota: parsed.quota },
      })
    } finally {
      await refresh(platformKeys.quotas(tenantId), platformKeys.trail)
    }
  },
  setCadence: async (tenantId: string, cadence: CadenceValue) => {
    await createApi().put('/platform/organisations/{organisation_id}/billing-cadence', {
      path: { organisation_id: tenantId },
      body: { cadence },
    })
    await refresh(platformKeys.cadence(tenantId), platformKeys.trail)
  },
  changePlan: async (tenantId: string, plan: PlanValue) => {
    await createApi().put('/platform/organisations/{organisation_id}/plan', {
      path: { organisation_id: tenantId },
      body: { plan },
    })
    await refresh(
      platformKeys.tenant(tenantId),
      platformKeys.tenants,
      platformKeys.offers(tenantId),
      platformKeys.limits(tenantId),
      platformKeys.quotas(tenantId),
      platformKeys.trail
    )
  },
}
