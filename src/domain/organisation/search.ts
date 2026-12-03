import {
  asInt,
  asOneOf,
  asString,
  dropUndefined,
  parseListSearch,
  type ListSearch,
} from '@/lib/search'

import { AUDIT_DAYS, type AuditDays } from './data/audit'

export type OrgSearch = ListSearch & {
  filter?: 'att' | 'old'
  actor?: string
  deployment?: string
  days?: Exclude<AuditDays, '7'>
  step?: 2 | 3
}

export function parseOrgSearch(raw: Record<string, unknown>): OrgSearch {
  const step = asInt(raw.step, 2)
  return dropUndefined({
    ...parseListSearch(raw),
    filter: asOneOf(raw.filter, ['all', 'att', 'old'] as const, 'all') as OrgSearch['filter'],
    actor: asString(raw.actor) === 'All members' ? undefined : asString(raw.actor),
    deployment:
      asString(raw.deployment) === 'All deployments' ? undefined : asString(raw.deployment),
    days: asOneOf(raw.days, AUDIT_DAYS, '7') as OrgSearch['days'],
    step: step === 2 || step === 3 ? step : undefined,
  })
}
