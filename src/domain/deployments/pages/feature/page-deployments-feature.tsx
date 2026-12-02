import { useDeleteDeployment, useGetDeployments } from '@/api/deployment.api'
import { PageDeploymentsOverview } from '../ui/page-deployments-overview'

export default function PageDeploymentsFeature() {
  const deployments = useGetDeployments()
  const remove = useDeleteDeployment()

  return (
    <PageDeploymentsOverview
      deployments={deployments.data ?? []}
      isLoading={deployments.isLoading}
      onDelete={(id) => remove.mutate(id)}
      onRefresh={() => void deployments.refetch()}
    />
  )
}
