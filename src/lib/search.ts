export type Dir = 'asc' | 'desc'

export type ListSearch = {
  q?: string
  sort?: string
  dir?: Dir
  page?: number
  pageSize?: number
  range?: string
  sheet?: string
  tab?: string
}

export const asString = (value: unknown): string | undefined => {
  if (typeof value === 'string') return value || undefined
  if (typeof value === 'number') return String(value)
  return undefined
}

export const asInt = (value: unknown, min = 1): number | undefined => {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN
  return Number.isInteger(n) && n >= min ? n : undefined
}

export function asOneOf<T extends string>(
  value: unknown,
  allowed: ReadonlyArray<T>,
  fallback?: T
): T | undefined {
  const s = asString(value)
  const hit = allowed.find((a) => a === s)
  return hit !== undefined && hit !== fallback ? hit : undefined
}

export function dropUndefined<T extends Record<string, unknown>>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T
}

export function parseListSearch(raw: Record<string, unknown>): ListSearch {
  const page = asInt(raw.page)
  const pageSize = asInt(raw.pageSize)
  return dropUndefined({
    q: asString(raw.q),
    sort: asString(raw.sort),
    dir: asOneOf(raw.dir, ['asc', 'desc'] as const, 'asc'),
    page: page === 1 ? undefined : page,
    pageSize: pageSize === 10 ? undefined : pageSize,
    range: asString(raw.range),
    sheet: asString(raw.sheet),
    tab: asString(raw.tab),
  })
}

export const withPageReset = <T extends ListSearch>(search: T, patch: Partial<T>): T =>
  dropUndefined({ ...search, page: undefined, ...patch })
