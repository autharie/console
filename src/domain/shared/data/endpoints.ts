import { ID } from './ids'
import { WEBHOOKS } from './webhooks'
import type { Endpoint } from '../types'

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
