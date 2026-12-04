import { asInt, asOneOf, asString, dropUndefined } from '@/lib/search'

import { BILLING_METRIC_KEYS, type BillingMetricKey, ACTIVITY_KEYS } from './metrics'
import { OFFER_KEYS } from './data/billing'
import { parseDay, RANGE_VALUES, type RangeValue } from './range'
import type { OfferKey } from './types'

type Paged = { page?: number; pageSize?: number }

const paged = (raw: Record<string, unknown>): Paged => {
  const page = asInt(raw.page)
  const pageSize = asInt(raw.pageSize)
  return {
    page: page === 1 ? undefined : page,
    pageSize: pageSize === 10 ? undefined : pageSize,
  }
}

type RangeSearch = { range?: RangeValue; from?: string; to?: string }

const ranged = (raw: Record<string, unknown>): RangeSearch => {
  const range = asOneOf(raw.range, RANGE_VALUES, '30d')
  const from = asString(raw.from)
  const to = asString(raw.to)
  const valid = range === 'custom' && parseDay(from) && parseDay(to)
  if (range === 'custom' && !valid) return {}
  return range === 'custom' ? { range, from, to } : { range }
}

export type OverviewSearch = RangeSearch & { metric?: string }

export const parseOverviewSearch = (raw: Record<string, unknown>): OverviewSearch =>
  dropUndefined({
    ...ranged(raw),
    metric: asOneOf(raw.metric, ACTIVITY_KEYS, 'sig'),
  })

export type BillingSearch = RangeSearch & { offer?: OfferKey; bm?: BillingMetricKey }

export const parseBillingSearch = (raw: Record<string, unknown>): BillingSearch =>
  dropUndefined({
    ...ranged(raw),
    offer: asOneOf(raw.offer, OFFER_KEYS),
    bm: asOneOf(raw.bm, BILLING_METRIC_KEYS, 'mrr'),
  })

export type DeploymentsSearch = Paged & {
  q?: string
  dp?: string
  status?: 'er' | 'in'
  sheet?: string
}

export const parseDeploymentsSearch = (raw: Record<string, unknown>): DeploymentsSearch =>
  dropUndefined({
    ...paged(raw),
    q: asString(raw.q),
    dp: asString(raw.dp),
    status: asOneOf(raw.status, ['er', 'in'] as const),
    sheet: asString(raw.sheet),
  })

export type OrganisationsSearch = Paged & { q?: string; filter?: 'pilot' | 'sus' }

export const parseOrganisationsSearch = (raw: Record<string, unknown>): OrganisationsSearch =>
  dropUndefined({
    ...paged(raw),
    q: asString(raw.q),
    filter: asOneOf(raw.filter, ['pilot', 'sus'] as const),
  })

export const TENANT_TABS = ['deployments', 'quotas', 'offers', 'features'] as const
export type TenantTab = (typeof TENANT_TABS)[number]

export type FlagFilter = 'on' | 'off' | 'ov'

export type TenantSearch = Paged & {
  tab?: TenantTab
  q?: string
  f?: FlagFilter
}

export const parseTenantSearch = (raw: Record<string, unknown>): TenantSearch =>
  dropUndefined({
    ...paged(raw),
    tab: asOneOf(raw.tab, TENANT_TABS, 'deployments'),
    q: asString(raw.q),
    f: asOneOf(raw.f, ['on', 'off', 'ov'] as const),
  })

export type PagedSearch = Paged & { sheet?: string }

export const parsePagedSearch = (raw: Record<string, unknown>): PagedSearch =>
  dropUndefined({ ...paged(raw), sheet: asString(raw.sheet) })

export type FeaturesSearch = Paged & {
  flag?: string
  view?: 'org'
  q?: string
  f?: FlagFilter
  sheet?: string
}

export const parseFeaturesSearch = (raw: Record<string, unknown>): FeaturesSearch =>
  dropUndefined({
    ...paged(raw),
    flag: asString(raw.flag),
    view: asOneOf(raw.view, ['org'] as const),
    q: asString(raw.q),
    f: asOneOf(raw.f, ['on', 'off', 'ov'] as const),
    sheet: asString(raw.sheet),
  })
