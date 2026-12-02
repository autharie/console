import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Schemas } from '@/api/api.client'
import { ACTIVITY, AVAILABILITY_DAYS, UPTIME, trafficFor } from '@/data/fixtures'
import type { DeploymentStatus } from '@/domain/deployments/types/deployment'
import type { TrafficRange } from '@/domain/deployments/overview/traffic-panel'
import { deploymentsDb } from './mock/deployments.db'
import { respond } from './mock/respond'

export const deploymentKeys = {
  all: ['deployments'] as const,
  offers: ['deployments', 'offers'] as const,
  releases: ['deployments', 'releases'] as const,
  traffic: (range: TrafficRange) => ['deployments', 'traffic', range] as const,
  activity: ['deployments', 'activity'] as const,
  availability: ['deployments', 'availability'] as const,
}

export const useGetDeployments = () =>
  useQuery({ queryKey: deploymentKeys.all, queryFn: () => respond(deploymentsDb.deployments) })

export const useGetOffers = () =>
  useQuery({ queryKey: deploymentKeys.offers, queryFn: () => respond(deploymentsDb.offers) })

export const useGetReleases = () =>
  useQuery({ queryKey: deploymentKeys.releases, queryFn: () => respond(deploymentsDb.releases) })

export const useGetTraffic = (range: TrafficRange) =>
  useQuery({
    queryKey: deploymentKeys.traffic(range),
    queryFn: () => respond(trafficFor(range)),
    placeholderData: keepPreviousData,
  })

export const useGetActivity = () =>
  useQuery({ queryKey: deploymentKeys.activity, queryFn: () => respond(ACTIVITY) })

export const useGetAvailability = () =>
  useQuery({
    queryKey: deploymentKeys.availability,
    queryFn: () => respond({ days: AVAILABILITY_DAYS, uptime: UPTIME }),
  })

export const useDeleteDeployment = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (deploymentId: string) => {
      deploymentsDb.deployments = deploymentsDb.deployments.filter(
        (entry) => entry.id !== deploymentId
      )
      return respond(null)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: deploymentKeys.all }),
  })
}

export const useSetDeploymentStatus = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: { deploymentId: string; status: DeploymentStatus }) => {
      deploymentsDb.deployments = deploymentsDb.deployments.map((entry) =>
        entry.id === request.deploymentId ? { ...entry, status: request.status } : entry
      )
      return respond(null)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: deploymentKeys.all }),
  })
}

export const useResizeCluster = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: { deploymentId: string; profile: Schemas.ClusterProfile }) => {
      deploymentsDb.deployments = deploymentsDb.deployments.map((entry) =>
        entry.id === request.deploymentId && typeof entry.distribution === 'object'
          ? {
              ...entry,
              distribution: {
                ...entry.distribution,
                customer_cloud: { ...entry.distribution.customer_cloud, profile: request.profile },
              },
            }
          : entry
      )
      return respond(null)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: deploymentKeys.all }),
  })
}
