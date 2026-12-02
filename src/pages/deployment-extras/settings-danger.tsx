import { PageDeploymentDanger } from '@/domain/deployments/pages/ui/page-deployment-danger'
import { useDeploymentId, useStore } from './store'
import { markDeleting, settingsStore } from './settings-store'

export function SettingsDangerPage() {
  const deploymentId = useDeploymentId()
  const { deployment } = useStore(settingsStore(deploymentId))

  return (
    <PageDeploymentDanger
      deployment={deployment}
      isLoading={false}
      onDelete={() => markDeleting(deploymentId)}
    />
  )
}
