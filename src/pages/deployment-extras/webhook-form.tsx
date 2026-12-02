import { useState } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { WEBHOOK_EVENTS, WEBHOOK_REALMS } from '@/data/deployment-extras/webhooks'
import { useDeploymentPath } from '@/domain/deployments/hooks/use-deployment-path'
import { emptyForm, formFromWebhook, toRequestBody, type WebhookForm } from '@/domain/webhooks/form'
import { PageWebhookForm } from '@/domain/webhooks/pages/ui/page-webhook-form'
import { useDeploymentId, useStore } from './store'
import { createWebhook, updateWebhook, webhooksStore } from './webhook-store'

export function WebhookFormPage() {
  const { webhookId } = useParams({ strict: false }) as { webhookId?: string }
  const deploymentId = useDeploymentId()
  const navigate = useNavigate()
  const deploymentPath = useDeploymentPath()
  const { webhooks } = useStore(webhooksStore(deploymentId))
  const [saving, setSaving] = useState(false)

  const editing = !!webhookId
  const webhook = webhooks.find((entry) => entry.id === webhookId)
  const initial = webhook ? formFromWebhook(webhook) : emptyForm(WEBHOOK_REALMS[0])

  const open = (id?: string) =>
    void navigate({ to: deploymentPath(id ? `/webhooks/${id}` : '/webhooks') })

  const submit = (form: WebhookForm) => {
    setSaving(true)
    setTimeout(() => {
      const body = toRequestBody(form)
      if (webhookId) {
        updateWebhook(deploymentId, webhookId, body)
        open(webhookId)
      } else {
        open(createWebhook(deploymentId, body).id)
      }
    }, 500)
  }

  return (
    <PageWebhookForm
      key={webhookId ?? 'new'}
      mode={editing ? 'edit' : 'create'}
      isLoading={false}
      initial={initial}
      realms={WEBHOOK_REALMS}
      catalogue={WEBHOOK_EVENTS}
      isSaving={saving}
      onSubmit={submit}
      onCancel={() => open(webhookId)}
    />
  )
}
