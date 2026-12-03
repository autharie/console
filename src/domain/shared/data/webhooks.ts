import { ID } from './ids'
import type { Webhook } from '../types'

export const WEBHOOKS: Webhook[] = [
  {
    id: ID.hook.wh1,
    url: 'https://api.acme-sante.fr/hooks/autharie',
    events: ['user.created', 'user.deleted', 'login.failed'],
    status: 'ok',
    label: 'Healthy',
    successRate: '99.6%',
  },
  {
    id: ID.hook.wh2,
    url: 'https://hooks.zapier.com/hooks/catch/1840/abx',
    events: ['user.created'],
    status: 'er',
    label: 'Failing',
    successRate: '0%',
  },
]
