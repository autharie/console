import { useGetDeploymentSettings, useStartUpgrade } from '@/api/deployment-settings.api'
import { useDeploymentId } from '@/domain/deployments/hooks/use-deployment-id'
import { progressOf } from '../../progress'
import { PageVersion } from '../ui/page-version'

export default function PageVersionFeature() {
  const deploymentId = useDeploymentId()
  const settings = useGetDeploymentSettings(deploymentId)
  const start = useStartUpgrade(deploymentId)

  return (
    <PageVersion
      deployment={settings.data?.deployment}
      releases={settings.data?.releases ?? []}
      progress={progressOf(settings.data?.inFlight)}
      isLoading={settings.isLoading}
      isUpgrading={start.isPending}
      onUpgrade={(version) => {
        if (!start.isPending) start.mutate(version)
      }}
    />
  )
}
