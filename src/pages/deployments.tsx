import { useState } from 'react'
import { PageDeploymentsOverview } from '@/domain/deployments/pages/ui/page-deployments-overview'
import { DEPLOYMENTS } from '@/data/fixtures'

export function DeploymentsPage() {
  const [deployments, setDeployments] = useState(DEPLOYMENTS)

  return (
    <PageDeploymentsOverview
      deployments={deployments}
      isLoading={false}
      onDelete={(id) => setDeployments((all) => all.filter((entry) => entry.id !== id))}
      onRefresh={() => setDeployments(DEPLOYMENTS)}
    />
  )
}
