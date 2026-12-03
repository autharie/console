import type { Policy } from '../types'

export const POLICIES: Policy[] = [
  {
    id: 'c3e26a90-5d74-4f3c-9b8a-4a9d2e7f3c01',
    effect: 'permit',
    segments: [
      { text: 'support-bot', kind: 'strong' },
      { text: ' can call ' },
      { text: 'users.read', kind: 'code' },
      { text: ' and ' },
      { text: 'users.reset_password', kind: 'code' },
      { text: ' on realm ' },
      { text: 'customers', kind: 'strong' },
      { text: ', weekdays 08:00–19:00' },
    ],
    match: {
      agent: 'support-bot',
      tools: ['users.read', 'users.reset_password'],
      weekdayHours: true,
    },
    note: '1,184 matches in 7 days',
  },
  {
    id: 'c3e26a90-5d74-4f3c-9b8a-4a9d2e7f3c02',
    effect: 'permit',
    segments: [
      { text: 'billing-agent', kind: 'strong' },
      { text: ' can call ' },
      { text: 'invoices.*', kind: 'code' },
    ],
    match: { agent: 'billing-agent', tools: ['invoices.read', 'invoices.create'] },
    note: '312 matches in 7 days',
  },
  {
    id: 'c3e26a90-5d74-4f3c-9b8a-4a9d2e7f3c03',
    effect: 'forbid',
    segments: [{ text: 'No agent can call ' }, { text: 'users.delete', kind: 'code' }],
    match: { agent: '*', tools: ['users.delete'] },
    note: '3 denials in 7 days',
  },
]
