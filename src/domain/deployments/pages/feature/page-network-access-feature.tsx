import { useParams } from '@tanstack/react-router'
import { useGetDeployments } from '@/api/deployment.api'
import { useGetNetworkAccess, usePutNetworkAccess } from '@/api/network-access.api'
import { PageNetworkAccess } from '../ui/page-network-access'

export default function PageNetworkAccessFeature() {
  const { deploymentId } = useParams({ strict: false }) as { deploymentId?: string }
  const deployments = useGetDeployments()
  const deployment =
    deployments.data?.find((entry) => entry.id === deploymentId) ?? deployments.data?.[0]
  const access = useGetNetworkAccess(deployment?.id)
  const save = usePutNetworkAccess(deployment?.id)

  return (
    <PageNetworkAccess
      deployment={deployment}
      access={access.data}
      isLoading={deployments.isLoading || access.isLoading}
      isSaving={save.isPending}
      onApply={(allowed) => save.mutate(allowed)}
    />
  )
}
