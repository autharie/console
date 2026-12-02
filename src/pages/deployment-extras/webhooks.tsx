import { useNavigate } from '@tanstack/react-router'
import { useDeploymentPath } from '@/domain/deployments/hooks/use-deployment-path'
import { describeLimit } from '@/domain/webhooks/limit'
import { PageWebhooks } from '@/domain/webhooks/pages/ui/page-webhooks'
import { useDeploymentId, useStore } from './store'
import { webhooksStore } from './webhook-store'

export function WebhooksPage() {
  const navigate = useNavigate()
  const deploymentPath = useDeploymentPath()
  const { webhooks } = useStore(webhooksStore(useDeploymentId()))

  return (
    <PageWebhooks
      isLoading={false}
      webhooks={webhooks}
      limit={describeLimit(webhooks.length, 'Business')}
      canManage
      onCreate={() => void navigate({ to: deploymentPath('/webhooks/new') })}
      onOpen={(webhookId) => void navigate({ to: deploymentPath(`/webhooks/${webhookId}`) })}
    />
  )
}
