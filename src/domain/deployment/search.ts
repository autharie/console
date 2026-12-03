import { asInt, asOneOf, asString, dropUndefined } from '@/lib/search'

import { METRIC_KEYS } from './data/metrics'
import type {
  LogLevel,
  LogRange,
  MetricKey,
  ResourceRange,
  TraceFilter,
  TraceSort,
  TrafficRange,
  UsageRange,
} from './types'

export type PageSearch = { page?: number; pageSize?: number }

const parsePage = (raw: Record<string, unknown>): PageSearch => {
  const page = asInt(raw.page)
  const pageSize = asInt(raw.pageSize)
  return {
    page: page === 1 ? undefined : page,
    pageSize: pageSize === 10 ? undefined : pageSize,
  }
}

export type SheetSearch = { sheet?: string }

export const parseSheetSearch = (raw: Record<string, unknown>): SheetSearch =>
  dropUndefined({ sheet: asString(raw.sheet) })

export type BackupsSearch = SheetSearch & PageSearch

export const parseBackupsSearch = (raw: Record<string, unknown>): BackupsSearch =>
  dropUndefined({ ...parsePage(raw), sheet: asString(raw.sheet) })

export type SecuritySearch = SheetSearch & PageSearch & { gpage?: number }

export const parseSecuritySearch = (raw: Record<string, unknown>): SecuritySearch => {
  const gpage = asInt(raw.gpage)
  return dropUndefined({
    ...parsePage(raw),
    sheet: asString(raw.sheet),
    gpage: gpage === 1 ? undefined : gpage,
  })
}

export type OverviewSearch = SheetSearch & { range?: TrafficRange; metric?: MetricKey }

export const parseOverviewSearch = (raw: Record<string, unknown>): OverviewSearch =>
  dropUndefined({
    sheet: asString(raw.sheet),
    range: asOneOf(raw.range, ['24h', '7d', '30d'] as const, '24h'),
    metric: asOneOf(raw.metric, METRIC_KEYS, 'req'),
  })

export const LOGS_STEP = 50
export const TRACES_STEP = 12

const parseLimit = (raw: unknown, step: number): number | undefined => {
  const limit = asInt(raw)
  return limit !== undefined && limit > step ? limit : undefined
}

export type LogsSearch = {
  limit?: number
  q?: string
  level?: LogLevel
  source?: string
  range?: LogRange
  bucket?: number
  open?: number
}

export const LOG_SOURCES = ['gateway', 'ferriskey-api', 'mailer', 'mcp', 'operator']

export const parseLogsSearch = (raw: Record<string, unknown>): LogsSearch =>
  dropUndefined({
    limit: parseLimit(raw.limit, LOGS_STEP),
    q: asString(raw.q),
    level: asOneOf(raw.level, ['info', 'warn', 'error'] as const),
    source: asOneOf(raw.source, LOG_SOURCES),
    range: asOneOf(raw.range, ['15m', '1h', '24h'] as const, '15m'),
    bucket: asInt(raw.bucket, 0),
    open: asInt(raw.open),
  })

export type TracesSearch = {
  limit?: number
  q?: string
  status?: TraceFilter
  sort?: TraceSort
  bucket?: number
  trace?: string
  span?: number
}

export const parseTracesSearch = (raw: Record<string, unknown>): TracesSearch => {
  const bucket = asInt(raw.bucket, 0)
  const span = asInt(raw.span, 0)
  return dropUndefined({
    limit: parseLimit(raw.limit, TRACES_STEP),
    q: asString(raw.q),
    status: asOneOf(raw.status, ['all', 'err', 'slow'] as const, 'all'),
    sort: asOneOf(raw.sort, ['dur', 'time'] as const, 'dur'),
    bucket: bucket !== undefined && bucket <= 6 ? bucket : undefined,
    trace: asString(raw.trace),
    span: span === 0 ? undefined : span,
  })
}

export type UsageSearch = {
  range?: UsageRange
  realm?: string
  res?: ResourceRange
}

export const USAGE_RANGES = ['7d', '30d', '90d'] as const

export const parseUsageSearch = (raw: Record<string, unknown>): UsageSearch =>
  dropUndefined({
    range: asOneOf(raw.range, USAGE_RANGES, '30d'),
    realm: asString(raw.realm),
    res: asOneOf(raw.res, ['1h', '24h', '7d'] as const, '1h'),
  })

export const omitDefault = <T>(value: T, fallback: T): T | undefined =>
  value === fallback ? undefined : value
