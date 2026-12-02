import type { Schemas } from '@/api/api.client'
import { deliveriesFor, webhooksFor } from '@/data/deployment-extras/webhooks'
import { keyedStore } from './store'

interface WebhooksState {
  webhooks: Schemas.WebhookView[]
  deliveries: Record<string, Schemas.WebhookDelivery[]>
}

export const webhooksStore = keyedStore<WebhooksState>((deploymentId) => {
  const webhooks = webhooksFor(deploymentId)
  return {
    webhooks,
    deliveries: Object.fromEntries(webhooks.map((entry) => [entry.id, deliveriesFor(entry.id)])),
  }
})

/** How long the deployment takes to apply a webhook and hand back its secret. */
const APPLY_MS = 2500

let created = 0
let requests = 0

const now = () => new Date().toISOString()

function change(
  deploymentId: string,
  webhookId: string,
  edit: (webhook: Schemas.WebhookView) => Schemas.WebhookView
) {
  webhooksStore(deploymentId).update((current) => ({
    ...current,
    webhooks: current.webhooks.map((entry) => (entry.id === webhookId ? edit(entry) : entry)),
  }))
}

function settle(deploymentId: string, webhookId: string) {
  setTimeout(() => {
    change(deploymentId, webhookId, (entry) => ({
      ...entry,
      state: { phase: 'Active', ferriskey_id: `fk_${entry.id}` },
      secret_version: entry.secret_version ?? 1,
      secret_received_at: entry.secret_received_at ?? now(),
    }))
  }, APPLY_MS)
}

function headerNames(body: Schemas.WebhookRequestBody): string[] {
  return (body.headers ?? []).map((header) => header.name)
}

export function createWebhook(
  deploymentId: string,
  body: Schemas.WebhookRequestBody
): Schemas.WebhookView {
  created += 1
  const webhook: Schemas.WebhookView = {
    id: `wh_new_${created}`,
    deployment_id: deploymentId,
    realm: body.realm ?? 'master',
    name: body.name,
    description: body.description,
    endpoint: body.endpoint,
    events: body.events,
    headers: headerNames(body),
    state: { phase: 'Pending' },
    created_at: now(),
    updated_at: now(),
    requests: [],
  }

  webhooksStore(deploymentId).update((current) => ({
    webhooks: [...current.webhooks, webhook],
    deliveries: { ...current.deliveries, [webhook.id]: [] },
  }))
  settle(deploymentId, webhook.id)
  return webhook
}

export function updateWebhook(
  deploymentId: string,
  webhookId: string,
  body: Schemas.WebhookRequestBody
) {
  change(deploymentId, webhookId, (entry) => ({
    ...entry,
    realm: body.realm ?? entry.realm,
    name: body.name,
    description: body.description,
    endpoint: body.endpoint,
    events: body.events,
    headers: headerNames(body),
    state: entry.state.phase === 'Failed' ? { phase: 'Pending' } : entry.state,
    updated_at: now(),
  }))
  settle(deploymentId, webhookId)
}

export function deleteWebhook(deploymentId: string, webhookId: string) {
  webhooksStore(deploymentId).update((current) => ({
    webhooks: current.webhooks.filter((entry) => entry.id !== webhookId),
    deliveries: Object.fromEntries(
      Object.entries(current.deliveries).filter(([id]) => id !== webhookId)
    ),
  }))
}

/** Returns the id of the request the rotation is tracked by, as the API does. */
export function rotateSecret(deploymentId: string, webhookId: string): string {
  requests += 1
  const requestId = `req_rotate_new_${requests}`

  setTimeout(() => {
    change(deploymentId, webhookId, (entry) => ({
      ...entry,
      secret_version: (entry.secret_version ?? 0) + 1,
      secret_received_at: now(),
      requests: [
        ...entry.requests,
        {
          id: requestId,
          kind: 'rotate_secret',
          phase: 'done',
          webhook_id: entry.id,
          created_at: now(),
          updated_at: now(),
        },
      ],
    }))
  }, APPLY_MS)

  return requestId
}

export function retryDelivery(deploymentId: string, webhookId: string, deliveryId: string) {
  setTimeout(() => {
    webhooksStore(deploymentId).update((current) => ({
      ...current,
      deliveries: {
        ...current.deliveries,
        [webhookId]: (current.deliveries[webhookId] ?? []).map((delivery) =>
          delivery.delivery_id === deliveryId
            ? {
                ...delivery,
                status: 'succeeded',
                attempt_count: delivery.attempt_count + 1,
                last_status_code: 200,
                last_error: null,
                updated_at: now(),
              }
            : delivery
        ),
      },
    }))
  }, 1500)
}
