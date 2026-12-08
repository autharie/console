import type { Schemas } from '@/api/api.client'

import type { Delivery, DeliveryStatus } from '../types'

export function deliveryStatus(status: Schemas.DeliveryStatus): DeliveryStatus {
  if (status === 'succeeded') return 'ok'
  if (status === 'failed') return 'er'
  return 'wa'
}

export const toDelivery = (source: Schemas.WebhookDelivery): Delivery => ({
  id: source.delivery_id,
  endpointId: source.webhook_id,
  event: source.event,
  at: new Date(source.created_at).getTime(),
  status: deliveryStatus(source.status),
  code: source.last_status_code ?? 0,
  attempts: source.attempt_count,
  api: { lastError: source.last_error ?? null, updatedAt: new Date(source.updated_at).getTime() },
})

export const byNewest = (a: Delivery, b: Delivery) => b.at - a.at

export const sortDeliveries = (deliveries: readonly Delivery[]): Delivery[] =>
  [...deliveries].sort(byNewest)
