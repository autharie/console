import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Schemas } from '@/api/api.client'
import { accessFrom } from '@/domain/deployments/network-access'
import { networkAccessDb } from './mock/network-access.db'
import { respond } from './mock/respond'

const OPEN: Schemas.NetworkAccess = { kind: 'open' }

export const networkAccessKeys = {
  detail: (deploymentId: string) => ['network-access', deploymentId] as const,
}

export const useGetNetworkAccess = (deploymentId: string | undefined) =>
  useQuery({
    queryKey: networkAccessKeys.detail(deploymentId ?? ''),
    queryFn: () => respond(networkAccessDb.byDeployment.get(deploymentId ?? '') ?? OPEN),
    enabled: deploymentId !== undefined,
  })

export const usePutNetworkAccess = (deploymentId: string | undefined) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (allowed: string[]) => {
      const access = accessFrom(allowed)
      networkAccessDb.byDeployment.set(deploymentId ?? '', access)
      return respond(access)
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: networkAccessKeys.detail(deploymentId ?? '') }),
  })
}
