import { useMutation, useQuery } from '@tanstack/react-query'
import type { Schemas } from '@/api/api.client'
import { platformKeys, useRefreshPlatform } from './platform.api'
import {
  applyFeatureDefault,
  applyFeatureOverride,
  readFeatureViews,
  readTenantFeatureViews,
} from './mock/platform.db'
import { respond } from './mock/respond'

export const featureKeys = {
  views: [...platformKeys.all, 'features'] as const,
  tenant: (organisationId: string) => [...platformKeys.all, 'features', organisationId] as const,
}

export const useGetFeatureViews = () =>
  useQuery({ queryKey: featureKeys.views, queryFn: () => respond(readFeatureViews()) })

export const useGetTenantFeatureViews = (organisationId: string) =>
  useQuery({
    queryKey: featureKeys.tenant(organisationId),
    queryFn: () => respond(readTenantFeatureViews(organisationId)),
  })

export const useSetFeatureDefault = () => {
  const refresh = useRefreshPlatform()

  return useMutation({
    mutationFn: async (request: { feature: Schemas.Feature; enabled: boolean }) => {
      await respond(null, 350)
      applyFeatureDefault(request.feature, request.enabled)
      return null
    },
    onSuccess: refresh,
  })
}

export const useSetFeatureOverride = () => {
  const refresh = useRefreshPlatform()

  return useMutation({
    mutationFn: async (request: {
      organisationId: string
      feature: Schemas.Feature
      enabled: boolean | null
    }) => {
      await respond(null, 350)
      applyFeatureOverride(request.organisationId, request.feature, request.enabled)
      return null
    },
    onSuccess: refresh,
  })
}
