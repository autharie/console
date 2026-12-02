import { useState } from 'react'
import { BILLING_ACCOUNT } from '@/data/fixtures'
import { TIERS } from '@/data/deployment-extras/tiers'
import { PageDeploymentResources } from '@/domain/deployments/pages/ui/page-deployment-resources'
import { useDeploymentId, useStore } from './store'
import { changeTier, settingsStore } from './settings-store'

export function SettingsResourcesPage() {
  const deploymentId = useDeploymentId()
  const { deployment, subscription } = useStore(settingsStore(deploymentId))
  const [changing, setChanging] = useState<string | null>(null)

  const change = (tier: string) => {
    if (changing) return
    setChanging(tier)
    setTimeout(() => {
      changeTier(deploymentId, tier)
      setChanging(null)
    }, 900)
  }

  return (
    <PageDeploymentResources
      deployment={deployment}
      isLoading={false}
      subscription={{
        subscription,
        isLoading: false,
        isError: false,
        tiers: TIERS,
        access: { canManage: true, account: BILLING_ACCOUNT },
        changing,
        onChange: change,
      }}
    />
  )
}
