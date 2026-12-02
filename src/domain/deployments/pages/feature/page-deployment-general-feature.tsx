import { useGetDeploymentSettings } from '@/api/deployment-settings.api'
import { useDeploymentId } from '../../hooks/use-deployment-id'
import { PageDeploymentGeneral } from '../ui/page-deployment-general'

export default function PageDeploymentGeneralFeature() {
  const settings = useGetDeploymentSettings(useDeploymentId())

  return (
    <PageDeploymentGeneral deployment={settings.data?.deployment} isLoading={settings.isLoading} />
  )
}
