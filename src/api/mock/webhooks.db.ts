import type { Schemas } from '@/api/api.client'
import { deliveriesFor, webhooksFor } from '@/data/deployment-extras/webhooks'

interface WebhooksDb {
  webhooks: Schemas.WebhookView[]
  deliveries: Record<string, Schemas.WebhookDelivery[]>
}

const databases = new Map<string, WebhooksDb>()

export function webhooksDbFor(deploymentId: string): WebhooksDb {
  let db = databases.get(deploymentId)
  if (!db) {
    const webhooks = webhooksFor(deploymentId)
    db = structuredClone({
      webhooks,
      deliveries: Object.fromEntries(webhooks.map((entry) => [entry.id, deliveriesFor(entry.id)])),
    })
    databases.set(deploymentId, db)
  }
  return db
}
