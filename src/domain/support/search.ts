import { asInt, asOneOf, asString, dropUndefined } from '@/lib/search'

import { NEW_TYPES, SEVERITY_VALUES, STATUS_FILTERS, TYPE_FILTERS } from './data/catalog'
import type { Severity, TicketStatus, TicketType } from './types'

export type PageSearch = { page?: number; pageSize?: number }

export type SupportListSearch = PageSearch & {
  status?: TicketStatus
  type?: TicketType
  q?: string
}

export type NewTicketSearch = {
  type?: (typeof NEW_TYPES)[number]
  dep?: string
  cat?: string
  sev?: Severity
  app?: string
  ref?: string
}

const DEFAULT_PAGE_SIZE = 10

function parsePage(raw: Record<string, unknown>): PageSearch {
  const page = asInt(raw.page)
  const pageSize = asInt(raw.pageSize)
  return {
    page: page === 1 ? undefined : page,
    pageSize: pageSize === DEFAULT_PAGE_SIZE ? undefined : pageSize,
  }
}

export const parseStaffListSearch = (raw: Record<string, unknown>): PageSearch =>
  dropUndefined(parsePage(raw))

export const parseSupportListSearch = (raw: Record<string, unknown>): SupportListSearch =>
  dropUndefined({
    status: asOneOf(raw.status, STATUS_FILTERS),
    type: asOneOf(raw.type, TYPE_FILTERS),
    q: asString(raw.q),
    ...parsePage(raw),
  })

export const parseNewTicketSearch = (raw: Record<string, unknown>): NewTicketSearch =>
  dropUndefined({
    type: asOneOf(raw.type, NEW_TYPES),
    dep: asString(raw.dep),
    cat: asString(raw.cat),
    sev: asOneOf(raw.sev, SEVERITY_VALUES),
    app: asString(raw.app),
    ref: asString(raw.ref),
  })

export const toQuery = (search: Record<string, string | number | undefined>) =>
  Object.fromEntries(
    Object.entries(search)
      .filter(([, v]) => v !== undefined && v !== '')
      .map(([k, v]) => [k, String(v)])
  )
