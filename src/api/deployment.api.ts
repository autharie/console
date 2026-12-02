import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deploymentsDb } from './mock/deployments.db'
import { respond } from './mock/respond'

export const deploymentKeys = {
  all: ['deployments'] as const,
}

export const useGetDeployments = () =>
  useQuery({ queryKey: deploymentKeys.all, queryFn: () => respond(deploymentsDb.deployments) })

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
