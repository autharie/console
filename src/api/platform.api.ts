import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Schemas } from '@/api/api.client'
import {
  applyReissue,
  applyRegister,
  applyRemove,
  applyService,
  applyTenantPlan,
  applyUpgrade,
  platformDb,
  readDataplanes,
  readEstate,
  readSignals,
  readTenants,
} from './mock/platform.db'
import { respond } from './mock/respond'

export const platformKeys = {
  all: ['platform'] as const,
  dataplanes: ['platform', 'dataplanes'] as const,
  tenants: ['platform', 'tenants'] as const,
  estate: ['platform', 'estate'] as const,
  signals: ['platform', 'signals'] as const,
  trail: ['platform', 'trail'] as const,
  upgrades: ['platform', 'upgrades'] as const,
}

export const useRefreshPlatform = () => {
  const queryClient = useQueryClient()

  return () => queryClient.invalidateQueries({ queryKey: platformKeys.all })
}

export const useGetDataplanes = () =>
  useQuery({ queryKey: platformKeys.dataplanes, queryFn: () => respond(readDataplanes()) })

export const useGetTenants = () =>
  useQuery({ queryKey: platformKeys.tenants, queryFn: () => respond(readTenants()) })

export const useGetEstate = () =>
  useQuery({ queryKey: platformKeys.estate, queryFn: () => respond(readEstate()) })

export const useGetSignals = () =>
  useQuery({ queryKey: platformKeys.signals, queryFn: () => respond(readSignals()) })

export const useGetTrail = () =>
  useQuery({ queryKey: platformKeys.trail, queryFn: () => respond(platformDb.trail) })

export const useGetUpgrades = () =>
  useQuery({ queryKey: platformKeys.upgrades, queryFn: () => respond(platformDb.upgrades) })

export const useSetService = () => {
  const refresh = useRefreshPlatform()

  return useMutation({
    mutationFn: async (request: { dataplaneId: string; service: Schemas.ServiceIntent }) => {
      await respond(null, 500)
      applyService(request.dataplaneId, request.service)
      return null
    },
    onSuccess: refresh,
  })
}

export const useReissueCredential = () => {
  const refresh = useRefreshPlatform()

  return useMutation({
    mutationFn: async (dataplaneId: string) => {
      await respond(null, 600)
      return applyReissue(dataplaneId)
    },
    onSuccess: refresh,
  })
}

export const useRegisterDataplane = () => {
  const refresh = useRefreshPlatform()

  return useMutation({
    mutationFn: async (request: Schemas.CreateDataPlaneRequest) => respond(applyRegister(request)),
    onSuccess: refresh,
  })
}

export const useRemoveDataplane = () => {
  const refresh = useRefreshPlatform()

  return useMutation({
    mutationFn: async (dataplaneId: string) => {
      applyRemove(dataplaneId)
      return respond(null)
    },
    onSuccess: refresh,
  })
}

export const useRequestUpgrade = () => {
  const refresh = useRefreshPlatform()

  return useMutation({
    mutationFn: async (request: Schemas.UpgradeDataplanesRequest) => {
      applyUpgrade(request)
      return respond(null)
    },
    onSuccess: refresh,
  })
}

export const useMoveTenantPlan = () => {
  const refresh = useRefreshPlatform()

  return useMutation({
    mutationFn: async (request: { organisationId: string; plan: Schemas.Plan }) => {
      await respond(null, 500)
      return applyTenantPlan(request.organisationId, request.plan) ?? null
    },
    onSuccess: refresh,
  })
}
