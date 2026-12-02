import { useGetDeploymentSettings, useMarkDeploymentDeleting } from '@/api/deployment-settings.api'
import { useDeploymentId } from '../../hooks/use-deployment-id'
import { PageDeploymentDanger } from '../ui/page-deployment-danger'

export default function PageDeploymentDangerFeature() {
  const deploymentId = useDeploymentId()
  const settings = useGetDeploymentSettings(deploymentId)
  const markDeleting = useMarkDeploymentDeleting(deploymentId)

  return (
    <PageDeploymentDanger
      deployment={settings.data?.deployment}
      isLoading={settings.isLoading}
      onDelete={() => markDeleting.mutate()}
    />
  )
}
