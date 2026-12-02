import { PageDeploymentGeneral } from '@/domain/deployments/pages/ui/page-deployment-general'
import { useDeploymentId, useStore } from './store'
import { settingsStore } from './settings-store'

export function SettingsGeneralPage() {
  const { deployment } = useStore(settingsStore(useDeploymentId()))

  return <PageDeploymentGeneral deployment={deployment} isLoading={false} />
}
