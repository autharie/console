import { useNavigate } from '@tanstack/react-router'
import { useGetWebhooks } from '@/api/webhook.api'
import { useDeploymentId } from '@/domain/deployments/hooks/use-deployment-id'
import { useDeploymentPath } from '@/domain/deployments/hooks/use-deployment-path'
import { describeLimit } from '../../limit'
import { PageWebhooks } from '../ui/page-webhooks'

export default function PageWebhooksFeature() {
  const navigate = useNavigate()
  const deploymentPath = useDeploymentPath()
  const webhooks = useGetWebhooks(useDeploymentId())
  const list = webhooks.data ?? []

  return (
    <PageWebhooks
      isLoading={webhooks.isLoading}
      webhooks={list}
      limit={describeLimit(list.length, 'Business')}
      canManage
      onCreate={() => void navigate({ to: deploymentPath('/webhooks/new') })}
      onOpen={(webhookId) => void navigate({ to: deploymentPath(`/webhooks/${webhookId}`) })}
    />
  )
}
