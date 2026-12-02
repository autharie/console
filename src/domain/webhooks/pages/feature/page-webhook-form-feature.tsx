import { useNavigate, useParams } from '@tanstack/react-router'
import { useCreateWebhook, useGetWebhooks, useUpdateWebhook } from '@/api/webhook.api'
import { WEBHOOK_EVENTS, WEBHOOK_REALMS } from '@/data/deployment-extras/webhooks'
import { useDeploymentId } from '@/domain/deployments/hooks/use-deployment-id'
import { useDeploymentPath } from '@/domain/deployments/hooks/use-deployment-path'
import { emptyForm, formFromWebhook, toRequestBody, type WebhookForm } from '../../form'
import { PageWebhookForm } from '../ui/page-webhook-form'

export default function PageWebhookFormFeature() {
  const { webhookId } = useParams({ strict: false }) as { webhookId?: string }
  const deploymentId = useDeploymentId()
  const navigate = useNavigate()
  const deploymentPath = useDeploymentPath()
  const webhooks = useGetWebhooks(deploymentId)
  const create = useCreateWebhook(deploymentId)
  const update = useUpdateWebhook(deploymentId)

  const editing = !!webhookId
  const webhook = (webhooks.data ?? []).find((entry) => entry.id === webhookId)
  const initial = webhook ? formFromWebhook(webhook) : emptyForm(WEBHOOK_REALMS[0])

  const open = (id?: string) =>
    void navigate({ to: deploymentPath(id ? `/webhooks/${id}` : '/webhooks') })

  const submit = (form: WebhookForm) => {
    const body = toRequestBody(form)
    if (webhookId) {
      update.mutate({ webhookId, body }, { onSuccess: () => open(webhookId) })
    } else {
      create.mutate(body, { onSuccess: (created) => open(created.id) })
    }
  }

  return (
    <PageWebhookForm
      key={`${webhookId ?? 'new'}${webhooks.isLoading ? '-loading' : ''}`}
      mode={editing ? 'edit' : 'create'}
      isLoading={webhooks.isLoading}
      initial={initial}
      realms={WEBHOOK_REALMS}
      catalogue={WEBHOOK_EVENTS}
      isSaving={create.isPending || update.isPending}
      onSubmit={submit}
      onCancel={() => open(webhookId)}
    />
  )
}
