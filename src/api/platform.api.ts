import { useEffect, useMemo } from 'react'
import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'

import * as sharedDb from './mock/shared.db'
import * as db from './mock/platform.db'
import {
  useDataPlanes,
  useDeployments,
  useExitSurveys,
  useReleases,
  useTenants,
} from './shared.api'
import { getSession } from '@/store/session'
import type {
  FlagValue,
  NewDataPlane,
  NewFlag,
  NewRelease,
  PlacedDeployment,
  PlatformDeployment,
} from '@/domain/platform/types'
import type { Deployment, Organisation, Tenant } from '@/domain/shared/types'

export const platformKeys = {
  all: ['platform'] as const,
  upgrades: ['platform', 'upgrades'] as const,
  flags: ['platform', 'flags'] as const,
  trail: ['platform', 'trail'] as const,
  offers: (tenantId: string) => ['platform', 'offers', tenantId] as const,
}

export const usePlatformTenants = useTenants
export const usePlatformDataPlanes = useDataPlanes
export const usePlatformReleases = useReleases

const SIZING: Record<string, readonly [string, string]> = {
  Starter: ['0.5', '1 GiB'],
  Business: ['2', '4 GiB'],
  Enterprise: ['4', '8 GiB'],
}

const toPlatformDeployment = (d: Deployment, organisation: string): PlatformDeployment => ({
  id: d.id,
  name: d.name,
  organisationId: d.orgId,
  organisation,
  dataPlane: d.dataPlane,
  offer: d.plan,
  status: d.status,
  label: d.label,
  lastArchive: d.lastArchive ?? (d.failure ? '—' : 'Today 03:00'),
})

const toPlaced = (d: Deployment, organisation: string): PlacedDeployment => {
  const [cpu, memory] = d.status === 'er' ? ['—', '—'] : (SIZING[d.plan] ?? ['—', '—'])
  return { id: d.id, name: d.name, organisation, cpu, memory, status: d.status, label: d.label }
}

export function usePlatformDeployments() {
  const deployments = useDeployments()
  const tenants = useTenants()
  const data = useMemo<PlatformDeployment[] | undefined>(
    () =>
      deployments.data && tenants.data
        ? deployments.data.map((d) =>
            toPlatformDeployment(d, tenants.data.find((t) => t.id === d.orgId)?.name ?? '')
          )
        : undefined,
    [deployments.data, tenants.data]
  )
  return { data, isLoading: deployments.isLoading || tenants.isLoading }
}

export function usePlacedDeployments(dataPlaneId: string) {
  const deployments = useDeployments()
  const tenants = useTenants()
  const planes = useDataPlanes()
  const data = useMemo<PlacedDeployment[] | undefined>(() => {
    const plane = planes.data?.find((p) => p.id === dataPlaneId)
    if (!deployments.data || !tenants.data || !plane) return undefined
    return deployments.data
      .filter((d) => d.dataPlane === plane.name)
      .map((d) => toPlaced(d, tenants.data.find((t) => t.id === d.orgId)?.name ?? ''))
  }, [deployments.data, tenants.data, planes.data, dataPlaneId])
  return { data, isLoading: deployments.isLoading || tenants.isLoading || planes.isLoading }
}

export function useExitReasons() {
  const surveys = useExitSurveys()
  return { data: surveys.data?.reasons, isLoading: surveys.isLoading }
}

export const useUpgradeRequests = () =>
  useQuery({ queryKey: platformKeys.upgrades, queryFn: db.listUpgrades })
export const useFlags = () => useQuery({ queryKey: platformKeys.flags, queryFn: db.listFlags })
export const useTrail = () => useQuery({ queryKey: platformKeys.trail, queryFn: db.listTrail })
export const useTenantOffers = (tenantId: string) =>
  useQuery({ queryKey: platformKeys.offers(tenantId), queryFn: () => db.getOffers(tenantId) })

let boundClient: QueryClient | null = null

export const useBindPlatformClient = () => {
  const client = useQueryClient()
  useEffect(() => {
    boundClient = client
  }, [client])
}

export const readCached = <T>(key: readonly unknown[]): T | undefined =>
  boundClient?.getQueryData<T>(key)

const refresh = async (...keys: ReadonlyArray<readonly unknown[]>) => {
  await Promise.all(keys.map((queryKey) => boundClient?.invalidateQueries({ queryKey })))
}

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

export const platformActions = {
  suspendTenant: async (id: string) => {
    await sharedDb.setTenantActive(id, false)
  },
  reactivateTenant: async (id: string) => {
    await sharedDb.setTenantActive(id, true)
  },
  actOnBehalf: async (tenant: Tenant) => {
    const existing = sharedDb.peek.organisations().find((o) => o.name === tenant.name)
    if (!existing) {
      const created: Organisation = {
        id: tenant.id,
        name: tenant.name,
        initials: initialsOf(tenant.name),
        plan: tenant.plan,
      }
      await sharedDb.addOrganisation(created)
    }
    getSession().setBehalf({
      name: tenant.name,
      organisationId: existing?.id ?? tenant.id,
      temporaryOrg: !existing,
    })
    return existing?.id ?? tenant.id
  },
  setOffer: async (tenantId: string, index: number, on: boolean) => {
    await db.setOffer(tenantId, index, on)
    await refresh(platformKeys.offers(tenantId))
  },
  drain: async (id: string) => {
    await sharedDb.setDataPlaneDraining(id, true)
  },
  undrain: async (id: string) => {
    await sharedDb.setDataPlaneDraining(id, false)
  },
  mapStandardStorage: async () => {
    await sharedDb.mapStandardStorage()
  },
  registerDataPlane: async (input: NewDataPlane) => {
    await sharedDb.addDataPlane(db.buildDataPlane(input))
  },
  requestUpgrade: async (dataPlanes: string[], version: string) => {
    await db.requestUpgrade(dataPlanes, version)
    await refresh(platformKeys.upgrades)
  },
  publishRelease: async (input: NewRelease) => {
    await sharedDb.addRelease(db.buildRelease(input))
  },
  withdrawRelease: async (version: string) => {
    await sharedDb.withdrawRelease(version)
  },
  setFlagValue: async (key: string, tenantId: string, value: FlagValue) => {
    await db.setFlagValue(key, tenantId, value)
    await refresh(platformKeys.flags)
  },
  assignFlag: async (key: string, tenantIds: string[], value: 'on' | 'off') => {
    await db.assignFlag({ key, tenantIds, value })
    await refresh(platformKeys.flags)
  },
  toggleFlagDefault: async (key: string) => {
    await db.toggleFlagDefault(key)
    await refresh(platformKeys.flags)
  },
  createFlag: async (input: NewFlag) => {
    await db.createFlag(input)
    await refresh(platformKeys.flags)
  },
  deleteFlag: async (key: string) => {
    await db.deleteFlag(key)
    await refresh(platformKeys.flags)
  },
  recordExitSurvey: async (input: sharedDb.NewExitSurvey) => {
    await sharedDb.recordExitSurvey(input)
  },
}
