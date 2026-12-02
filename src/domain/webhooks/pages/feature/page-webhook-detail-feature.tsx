import { useState } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import {
  useDeleteWebhook,
  useGetWebhookDeliveries,
  useGetWebhooks,
  useRetryDelivery,
  useRotateWebhookSecret,
} from '@/api/webhook.api'
import { secretOf } from '@/data/deployment-extras/webhooks'
import { useDeploymentId } from '@/domain/deployments/hooks/use-deployment-id'
import { useDeploymentPath } from '@/domain/deployments/hooks/use-deployment-path'
import { useTickingClock } from '@/hooks/use-ticking-clock'
import { secretPanel, type Rotation } from '../../secret'
import { PageWebhookDetail } from '../ui/page-webhook-detail'

export default function PageWebhookDetailFeature() {
  const { webhookId } = useParams({ strict: false }) as { webhookId?: string }
  const deploymentId = useDeploymentId()
  const navigate = useNavigate()
  const deploymentPath = useDeploymentPath()
  const webhooks = useGetWebhooks(deploymentId)
  const deliveries = useGetWebhookDeliveries(deploymentId, webhookId)
  const remove = useDeleteWebhook(deploymentId)
  const rotate = useRotateWebhookSecret(deploymentId)
  const retry = useRetryDelivery(deploymentId)
  const now = useTickingClock(1000)

  const [watchedSince] = useState(() => Date.now())
  const [rotation, setRotation] = useState<Rotation | null>(null)
  const [revealed, setRevealed] = useState<{ secret: string; version: number } | null>(null)
  const [isRevealing, setIsRevealing] = useState(false)
  const [filter, setFilter] = useState('all')
  const [requested, setRequested] = useState<ReadonlySet<string>>(new Set())

  const webhook = (webhooks.data ?? []).find((entry) => entry.id === webhookId)
  const panel = webhook ? secretPanel(webhook, rotation, now, watchedSince) : null
  const shownSecret =
    panel?.kind === 'ready' && revealed?.version === panel.version ? revealed.secret : null
  const all = deliveries.data ?? []

  const goToList = () => void navigate({ to: deploymentPath('/webhooks') })

  return (
    <PageWebhookDetail
      isLoading={webhooks.isLoading}
      webhook={webhook}
      canManage
      isDeleting={remove.isPending}
      secret={{
        panel: panel ?? { kind: 'generating' },
        revealed: shownSecret,
        isRevealing,
        isRotating: rotate.isPending,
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
          const startedAt = Date.now()
          const versionBefore = webhook.secret_version ?? null
          rotate.mutate(webhook.id, {
            onSuccess: (requestId) => setRotation({ requestId, startedAt, versionBefore }),
          })
        },
      }}
      deliveries={{
        isLoading: deliveries.isLoading,
        deliveries: filter === 'all' ? all : all.filter((entry) => entry.status === filter),
        filter,
        onFilter: setFilter,
        requested,
        canManage: true,
        now,
        onRetry: (deliveryId) => {
          if (!webhookId) return
          setRequested((current) => new Set(current).add(deliveryId))
          retry.mutate({ webhookId, deliveryId })
        },
      }}
      onBack={goToList}
      onEdit={() => void navigate({ to: deploymentPath(`/webhooks/${webhookId}/edit`) })}
      onDelete={() => {
        if (!webhookId) return
        remove.mutate(webhookId, { onSuccess: goToList })
      }}
    />
  )
}
