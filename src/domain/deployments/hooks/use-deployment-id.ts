import { useParams } from '@tanstack/react-router'
import { FEATURED_DEPLOYMENT_ID } from '@/data/ids'

export function useDeploymentId(): string {
  const { deploymentId } = useParams({ strict: false }) as { deploymentId?: string }
  return deploymentId ?? FEATURED_DEPLOYMENT_ID
}
