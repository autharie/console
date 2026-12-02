import { useGetDeploymentSettings, useSaveUpgradeSettings } from '@/api/deployment-settings.api'
import { useDeploymentId } from '@/domain/deployments/hooks/use-deployment-id'
import { PageAutomaticUpgrades } from '../ui/page-automatic-upgrades'

export default function PageAutomaticUpgradesFeature() {
  const deploymentId = useDeploymentId()
  const settings = useGetDeploymentSettings(deploymentId)
  const save = useSaveUpgradeSettings(deploymentId)

  return (
    <PageAutomaticUpgrades
      deployment={settings.data?.deployment}
      isLoading={settings.isLoading}
      isSaving={save.isPending}
      onSave={(request) => {
        if (!save.isPending) save.mutate(request)
      }}
    />
  )
}
