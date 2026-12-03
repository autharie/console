import { asInt, asOneOf, asString, dropUndefined } from '@/lib/search'

import { parseDay } from '../../lib/series'
import type { DeliveryRange, MetricKey, OverviewRange, SimWhen, UserFilter } from '../../types'
import { METRICS, SIM_AGENTS, SIM_TOOLS } from '../../data/constants'

export type Raw = Record<string, unknown>

const SHEET_KEY = /^[a-z]+(:[A-Za-z0-9._~:-]{1,200})?$/

export const DEFAULT_PAGE_SIZE = 10

export const USERS_PAGE_SIZE = 7

export const sheetOf = (raw: Raw) => {
  const value = asString(raw.sheet)
  return value && SHEET_KEY.test(value) ? value : undefined
}

export type PageSearch = { page?: number; pageSize?: number; sheet?: string }

export function parsePage(raw: Raw): PageSearch {
  const page = asInt(raw.page)
  const size = asInt(raw.pageSize)
  return dropUndefined({
    page: page === 1 ? undefined : page,
    pageSize: size === 25 || size === 50 ? size : undefined,
    sheet: sheetOf(raw),
  })
}

export type ApplicationsSearch = PageSearch & { code?: 'js' | 'rust' | 'curl' }

export const parseApplications = (raw: Raw): ApplicationsSearch =>
  dropUndefined({
    ...parsePage(raw),
    code: asOneOf(raw.code, ['js', 'rust', 'curl'] as const, 'js'),
  })

export type UsersSearch = PageSearch & { q?: string; filter?: UserFilter }

export const parseUsers = (raw: Raw): UsersSearch =>
  dropUndefined({
    ...parsePage(raw),
    pageSize: undefined,
    q: asString(raw.q),
    filter: asOneOf(raw.filter, ['nomfa', 'locked', 'unv'] as const),
  })

export type OverviewSearch = {
  metric?: MetricKey
  range?: OverviewRange
  from?: string
  to?: string
  sheet?: string
}

export function parseOverview(raw: Raw): OverviewSearch {
  const metric = asOneOf(
    raw.metric,
    METRICS.map((m) => m.key),
    'sig'
  )
  const range = asOneOf(raw.range, ['24h', '7d', '90d', 'custom'] as const)
  const from = asString(raw.from)
  const to = asString(raw.to)
  const custom = range === 'custom' && parseDay(from) && parseDay(to)
  return dropUndefined({
    metric,
    range: range === 'custom' && !custom ? undefined : range,
    from: custom ? from : undefined,
    to: custom ? to : undefined,
    sheet: sheetOf(raw),
  })
}

export type AgentsSearch = PageSearch & {
  agent?: string
  tool?: string
  when?: SimWhen
}

export const parseAgents = (raw: Raw): AgentsSearch => {
  const agent = asString(raw.agent)
  const tool = asString(raw.tool)
  return dropUndefined({
    ...parsePage(raw),
    agent: agent && SIM_AGENTS.includes(agent) && agent !== 'support-bot' ? agent : undefined,
    tool: tool && SIM_TOOLS.includes(tool) && tool !== 'users.reset_password' ? tool : undefined,
    when: asOneOf(raw.when, ['we'] as const),
  })
}

export type DeliveriesSearch = PageSearch & {
  endpoint?: string
  status?: 'ok' | 'er' | 'wa'
  range?: DeliveryRange
  from?: string
  to?: string
}

export function parseDeliveries(raw: Raw): DeliveriesSearch {
  const range = asOneOf(raw.range, ['24h', '7d', 'custom'] as const)
  const from = asString(raw.from)
  const to = asString(raw.to)
  const custom = range === 'custom' && parseDay(from) && parseDay(to)
  return dropUndefined({
    ...parsePage(raw),
    endpoint: asString(raw.endpoint),
    status: asOneOf(raw.status, ['ok', 'er', 'wa'] as const),
    range: range === 'custom' && !custom ? undefined : range,
    from: custom ? from : undefined,
    to: custom ? to : undefined,
  })
}
