import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import type { Schemas } from '@/api/api.client'
import { respond } from './mock/respond'
import { webhooksDbFor } from './mock/webhooks.db'

const APPLY_MS = 2500
const CREATE_MS = 500
const RETRY_MS = 1500

let created = 0
let requests = 0

export const webhookKeys = {
  all: (deploymentId: string) => ['webhooks', deploymentId] as const,
  list: (deploymentId: string) => ['webhooks', deploymentId, 'list'] as const,
  deliveries: (deploymentId: string, webhookId: string) =>
    ['webhooks', deploymentId, 'deliveries', webhookId] as const,
}

const now = () => new Date().toISOString()

const headerNames = (body: Schemas.WebhookRequestBody): string[] =>
  (body.headers ?? []).map((header) => header.name)

function change(
  deploymentId: string,
  webhookId: string,
  edit: (webhook: Schemas.WebhookView) => Schemas.WebhookView
) {
  const db = webhooksDbFor(deploymentId)
  db.webhooks = db.webhooks.map((entry) => (entry.id === webhookId ? edit(entry) : entry))
}

function settle(queryClient: QueryClient, deploymentId: string, webhookId: string) {
  setTimeout(() => {
    change(deploymentId, webhookId, (entry) => ({
      ...entry,
      state: { phase: 'Active', ferriskey_id: `fk_${entry.id}` },
      secret_version: entry.secret_version ?? 1,
      secret_received_at: entry.secret_received_at ?? now(),
    }))
    void queryClient.invalidateQueries({ queryKey: webhookKeys.all(deploymentId) })
  }, APPLY_MS)
}

export const useGetWebhooks = (deploymentId: string) =>
  useQuery({
    queryKey: webhookKeys.list(deploymentId),
    queryFn: () => respond(webhooksDbFor(deploymentId).webhooks),
  })

export const useGetWebhookDeliveries = (deploymentId: string, webhookId: string | undefined) =>
  useQuery({
    queryKey: webhookKeys.deliveries(deploymentId, webhookId ?? ''),
    queryFn: () => respond((webhookId && webhooksDbFor(deploymentId).deliveries[webhookId]) || []),
  })

export const useCreateWebhook = (deploymentId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (body: Schemas.WebhookRequestBody) => {
      await respond(null, CREATE_MS)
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
      const db = webhooksDbFor(deploymentId)
      db.webhooks = [...db.webhooks, webhook]
      db.deliveries = { ...db.deliveries, [webhook.id]: [] }
      settle(queryClient, deploymentId, webhook.id)
      return respond(webhook, 0)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: webhookKeys.all(deploymentId) }),
  })
}

export const useUpdateWebhook = (deploymentId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: { webhookId: string; body: Schemas.WebhookRequestBody }) => {
      await respond(null, CREATE_MS)
      const { webhookId, body } = request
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
      settle(queryClient, deploymentId, webhookId)
      return respond(null, 0)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: webhookKeys.all(deploymentId) }),
  })
}

export const useDeleteWebhook = (deploymentId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (webhookId: string) => {
      const db = webhooksDbFor(deploymentId)
      db.webhooks = db.webhooks.filter((entry) => entry.id !== webhookId)
      db.deliveries = Object.fromEntries(
        Object.entries(db.deliveries).filter(([id]) => id !== webhookId)
      )
      return respond(null)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: webhookKeys.all(deploymentId) }),
  })
}

export const useRotateWebhookSecret = (deploymentId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (webhookId: string) => {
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
        void queryClient.invalidateQueries({ queryKey: webhookKeys.all(deploymentId) })
      }, APPLY_MS)

      return respond(requestId, 0)
    },
  })
}

export const useRetryDelivery = (deploymentId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: { webhookId: string; deliveryId: string }) => {
      const { webhookId, deliveryId } = request
      setTimeout(() => {
        const db = webhooksDbFor(deploymentId)
        db.deliveries = {
          ...db.deliveries,
          [webhookId]: (db.deliveries[webhookId] ?? []).map((delivery) =>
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
        }
        void queryClient.invalidateQueries({
          queryKey: webhookKeys.deliveries(deploymentId, webhookId),
        })
      }, RETRY_MS)
      return respond(null, 0)
    },
  })
}
