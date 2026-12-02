import { useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { deploymentFor } from '@/data/observability/deployment'
import { networkAccessFor } from '@/data/observability/network-access'
import { PageNetworkAccess } from '@/domain/deployments/pages/ui/page-network-access'
import { accessFrom } from '@/domain/deployments/network-access'

function SecurityScreen({ deploymentId }: { deploymentId: string | undefined }) {
  const deployment = deploymentFor(deploymentId)
  const [access, setAccess] = useState(() => networkAccessFor(deployment.id))

  return (
    <PageNetworkAccess
      deployment={deployment}
      access={access}
      isLoading={false}
      isSaving={false}
      onApply={(allowed) => setAccess(accessFrom(allowed))}
    />
  )
}

export function SecurityPage() {
  const { deploymentId } = useParams({ strict: false }) as { deploymentId?: string }

  // One state per deployment, so changing the deployment does not carry ranges over.
  return <SecurityScreen key={deploymentId} deploymentId={deploymentId} />
}
