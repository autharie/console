import type { AuditEvent } from '../types'

export const AUDIT_EVENTS: AuditEvent[] = [
  {
    id: 'b3a1c5d0-1f2e-4a6b-8c70-9d0e1f2a3b01',
    time: 'Dec 2 09:41',
    actor: 'Nathael Bonnal',
    action: 'deployment.create',
    target: 'acme-eu',
    source: '92.184.12.8',
    ageDays: 0,
  },
  {
    id: 'b3a1c5d0-1f2e-4a6b-8c70-9d0e1f2a3b02',
    time: 'Dec 2 09:30',
    actor: 'Autharie',
    action: 'deployment.upgrade',
    target: 'acme-staging · 0.9.1 → 0.9.2',
    source: 'maintenance window',
    ageDays: 0,
  },
  {
    id: 'b3a1c5d0-1f2e-4a6b-8c70-9d0e1f2a3b03',
    time: 'Dec 1 18:02',
    actor: 'Léa Martin',
    action: 'network.allowlist.update',
    target: 'acme-prod · 2 ranges',
    source: '81.250.3.44',
    ageDays: 1,
  },
  {
    id: 'b3a1c5d0-1f2e-4a6b-8c70-9d0e1f2a3b04',
    time: 'Dec 1 17:40',
    actor: 'Léa Martin',
    action: 'invitation.accept',
    target: 'role Developer',
    source: '81.250.3.44',
    ageDays: 1,
  },
  {
    id: 'b3a1c5d0-1f2e-4a6b-8c70-9d0e1f2a3b05',
    time: 'Dec 1 11:15',
    actor: 'API token ci-deploy',
    action: 'application.update',
    target: 'patient-portal-spa',
    source: 'GitHub Actions',
    ageDays: 1,
  },
  {
    id: 'b3a1c5d0-1f2e-4a6b-8c70-9d0e1f2a3b06',
    time: 'Nov 30 22:04',
    actor: 'support-bot',
    action: 'agent.call.denied',
    target: 'users.delete',
    source: 'MCP',
    ageDays: 2,
  },
  {
    id: 'b3a1c5d0-1f2e-4a6b-8c70-9d0e1f2a3b07',
    time: 'Nov 29 16:20',
    actor: 'Hugo Petit',
    action: 'billing.payment_method.update',
    target: 'Visa •••• 4242',
    source: '90.12.77.1',
    ageDays: 3,
  },
  {
    id: 'b3a1c5d0-1f2e-4a6b-8c70-9d0e1f2a3b08',
    time: 'Nov 24 03:06',
    actor: 'Autharie',
    action: 'deployment.upgrade',
    target: 'acme-prod · 0.9.0 → 0.9.1',
    source: 'maintenance window',
    ageDays: 8,
  },
]

export const AUDIT_ACTORS = [
  'All members',
  'Nathael Bonnal',
  'Léa Martin',
  'Hugo Petit',
  'API token ci-deploy',
  'Autharie',
  'support-bot',
] as const

export const AUDIT_DAYS = ['7', '30', '90'] as const

export type AuditDays = (typeof AUDIT_DAYS)[number]
