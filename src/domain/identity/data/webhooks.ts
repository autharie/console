import { ID } from '@/domain/shared/data/ids'
import { WEBHOOKS } from '@/domain/shared/data/webhooks'
import { NOW, rnd, setSeed } from '@/lib/seeded'

import type { Delivery, Endpoint } from '../types'

const ENDPOINT_EXTRAS: Record<string, Omit<Endpoint, 'id' | 'url' | 'events'>> = {
  [ID.hook.wh1]: {
    name: 'CRM sync',
    desc: 'Sync new patients into the CRM',
    enabled: true,
    broken: false,
    headers: [{ name: 'X-Api-Key', value: 'k_live_8f2c91' }],
    retry: null,
  },
  [ID.hook.wh2]: {
    name: 'Zapier signup alert',
    desc: 'Zapier alert when a patient signs up',
    enabled: true,
    broken: true,
    headers: [],
    retry: { att: 5 },
  },
}

export const ENDPOINTS: Endpoint[] = WEBHOOKS.map((hook) => ({
  id: hook.id,
  url: hook.url,
  events: [...hook.events],
  ...ENDPOINT_EXTRAS[hook.id],
}))

export const deliveryId = (n: number) =>
  `d4f81b20-6e85-4a4d-8c9b-${n.toString(16).padStart(12, '0')}`

export function buildDeliveries(userCount: number): Delivery[] {
  setSeed(77)
  let t = NOW.getTime() - 4 * 60e3
  const list: Delivery[] = []
  const wh1Events = ['user.created', 'user.deleted', 'login.failed']
  for (let i = 0; i < 260; i++) {
    t -= (5 + rnd() * 150) * 60e3
    const second = rnd() < 0.3
    const endpointId = second ? ID.hook.wh2 : ID.hook.wh1
    const event = second
      ? 'user.created'
      : rnd() < 0.6
        ? 'login.failed'
        : wh1Events[Math.floor(rnd() * 2)]
    let status: Delivery['status'] = 'ok'
    let code = 200
    let ms = 40 + Math.round(rnd() * 140)
    let attempts = 1
    if (second && t > NOW.getTime() - 2 * 864e5) {
      status = 'er'
      code = 410
      attempts = 1 + Math.floor(rnd() * 5)
      ms = 90 + Math.round(rnd() * 60)
    } else if (!second && rnd() < 0.07) {
      status = 'er'
      const r = rnd()
      if (r < 0.35) {
        code = 500
        ms = 320
      } else if (r < 0.6) {
        code = 504
        ms = 10000
      } else if (r < 0.8) {
        code = 404
        ms = 70
      } else {
        code = 202
        ms = 60
      }
      attempts = 1 + Math.floor(rnd() * 3)
    }
    if (status === 'ok' && event === 'user.created' && rnd() < 0.8) code = 201
    list.push({
      id: deliveryId(9300 - i),
      endpointId,
      event,
      at: t,
      status,
      code,
      ms,
      attempts,
      userIndex: Math.floor(rnd() * userCount),
      replays: 0,
    })
  }
  list.unshift({
    id: deliveryId(9301),
    endpointId: ID.hook.wh1,
    event: 'login.failed',
    at: NOW.getTime() - 30e3,
    status: 'wa',
    code: 503,
    ms: 5200,
    attempts: 2,
    userIndex: 2,
    replays: 0,
  })
  return list
}

export const RETENTION_DAYS = 14
