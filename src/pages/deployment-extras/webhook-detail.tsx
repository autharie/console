import { useState } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { secretOf } from '@/data/deployment-extras/webhooks'
import { useDeploymentPath } from '@/domain/deployments/hooks/use-deployment-path'
import { PageWebhookDetail } from '@/domain/webhooks/pages/ui/page-webhook-detail'
import { secretPanel, type Rotation } from '@/domain/webhooks/secret'
import { useTickingClock } from '@/hooks/use-ticking-clock'
import { useDeploymentId, useStore } from './store'
import { deleteWebhook, retryDelivery, rotateSecret, webhooksStore } from './webhook-store'

export function WebhookDetailPage() {
  const { webhookId } = useParams({ strict: false }) as { webhookId?: string }
  const deploymentId = useDeploymentId()
  const navigate = useNavigate()
  const deploymentPath = useDeploymentPath()
  const { webhooks, deliveries } = useStore(webhooksStore(deploymentId))
  const now = useTickingClock(1000)

  const [watchedSince] = useState(() => Date.now())
  const [rotation, setRotation] = useState<Rotation | null>(null)
  const [revealed, setRevealed] = useState<{ secret: string; version: number } | null>(null)
  const [isRevealing, setIsRevealing] = useState(false)
  const [filter, setFilter] = useState('all')
  const [requested, setRequested] = useState<ReadonlySet<string>>(new Set())

  const webhook = webhooks.find((entry) => entry.id === webhookId)
  const panel = webhook ? secretPanel(webhook, rotation, now, watchedSince) : null
  const shownSecret =
    panel?.kind === 'ready' && revealed?.version === panel.version ? revealed.secret : null
  const all = (webhookId && deliveries[webhookId]) || []

  const goToList = () => void navigate({ to: deploymentPath('/webhooks') })

  return (
    <PageWebhookDetail
      isLoading={false}
      webhook={webhook}
      canManage
      isDeleting={false}
      secret={{
        panel: panel ?? { kind: 'generating' },
        revealed: shownSecret,
        isRevealing,
        isRotating: false,
        canManage: true,
        onReveal: () => {
          if (!webhook?.secret_version) return
          const version = webhook.secret_version
          setIsRevealing(true)
          setTimeout(() => {
            setRevealed({ secret: secretOf(webhook.id, version), version })
            setIsRevealing(false)
          }, 400)
        },
        onHide: () => setRevealed(null),
        onRotate: () => {
          if (!webhook) return
          setRevealed(null)
          setRotation({
            requestId: rotateSecret(deploymentId, webhook.id),
            startedAt: Date.now(),
            versionBefore: webhook.secret_version ?? null,
          })
        },
      }}
      deliveries={{
        isLoading: false,
        deliveries: filter === 'all' ? all : all.filter((entry) => entry.status === filter),
        filter,
        onFilter: setFilter,
        requested,
        canManage: true,
        now,
        onRetry: (deliveryId) => {
          if (!webhookId) return
          setRequested((current) => new Set(current).add(deliveryId))
          retryDelivery(deploymentId, webhookId, deliveryId)
        },
      }}
      onBack={goToList}
      onEdit={() => void navigate({ to: deploymentPath(`/webhooks/${webhookId}/edit`) })}
      onDelete={() => {
        if (!webhookId) return
        deleteWebhook(deploymentId, webhookId)
        goToList()
      }}
    />
  )
}
