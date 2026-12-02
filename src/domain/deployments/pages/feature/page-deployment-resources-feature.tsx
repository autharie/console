import { useChangeTier, useGetDeploymentSettings } from '@/api/deployment-settings.api'
import { TIERS } from '@/data/deployment-extras/tiers'
import { BILLING_ACCOUNT } from '@/data/fixtures'
import { useDeploymentId } from '../../hooks/use-deployment-id'
import { PageDeploymentResources } from '../ui/page-deployment-resources'

export default function PageDeploymentResourcesFeature() {
  const deploymentId = useDeploymentId()
  const settings = useGetDeploymentSettings(deploymentId)
  const change = useChangeTier(deploymentId)

  return (
    <PageDeploymentResources
      deployment={settings.data?.deployment}
      isLoading={settings.isLoading}
      subscription={{
        subscription: settings.data?.subscription,
        isLoading: settings.isLoading,
        isError: false,
        tiers: TIERS,
        access: { canManage: true, account: BILLING_ACCOUNT },
        changing: change.isPending ? change.variables : null,
        onChange: (tier) => {
          if (!change.isPending) change.mutate(tier)
        },
      }}
    />
  )
}
