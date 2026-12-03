import type { Severity, TicketStatus, TicketType } from '../types'

export type Option = readonly [value: string, label: string]

export const CATEGORIES: Record<TicketType, ReadonlyArray<Option>> = {
  org: [
    ['billing', 'Billing and invoices'],
    ['members', 'Members and roles'],
    ['plan', 'Plan and quotas'],
    ['security', 'Security and compliance'],
    ['privacy', 'Data and privacy'],
    ['general', 'General question'],
  ],
  dep: [
    ['provisioning', 'Creation or provisioning'],
    ['signin', 'Sign-in and tokens'],
    ['performance', 'Performance and errors'],
    ['upgrade', 'Upgrade, backup or restore'],
    ['network', 'Network, domain or certificate'],
    ['webhooks', 'Webhooks'],
    ['other', 'Something else'],
  ],
}

export type SeverityDef = {
  value: Severity
  label: string
  hint: string
  sla: string
  hours: number
}

export const SEVERITIES: ReadonlyArray<SeverityDef> = [
  {
    value: 'blocked',
    label: 'Production is down',
    hint: 'Users cannot sign in, or the deployment will not start.',
    sla: '1 hour, 24/7',
    hours: 1,
  },
  {
    value: 'degraded',
    label: 'Degraded or intermittent',
    hint: 'It works, but with errors or slowness.',
    sla: '4 business hours',
    hours: 4,
  },
  {
    value: 'question',
    label: 'Question or request',
    hint: 'Nothing is broken.',
    sla: '1 business day',
    hours: 24,
  },
]

export const STATUS_LABEL: Record<TicketStatus, { tone: 'in' | 'wa' | 'ok'; label: string }> = {
  open: { tone: 'in', label: 'Open' },
  wait: { tone: 'wa', label: 'Awaiting your reply' },
  done: { tone: 'ok', label: 'Resolved' },
}

export const STATUS_FILTERS = ['open', 'wait', 'done'] as const
export const TYPE_FILTERS = ['org', 'dep'] as const
export const NEW_TYPES = ['deployment', 'organisation'] as const
export const SEVERITY_VALUES = ['blocked', 'degraded', 'question'] as const
export const DEFAULT_SEVERITY: Severity = 'degraded'

export const severityOf = (value: Severity): SeverityDef =>
  SEVERITIES.find((s) => s.value === value) ?? SEVERITIES[1]!

export const categoryLabel = (type: TicketType, category: string): string =>
  CATEGORIES[type].find(([value]) => value === category)?.[1] ?? category

export const defaultCategory = (type: TicketType): string => (type === 'dep' ? 'other' : 'general')

export const isCategory = (type: TicketType, category: string): boolean =>
  CATEGORIES[type].some(([value]) => value === category)
