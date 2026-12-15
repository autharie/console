import type { Schemas } from '@/api/api.client'

import { PAGE_TYPE_IDS } from '../types'
import type { PageTypeId, ThemeList, ThemeSummary } from '../types'

const fail = (field: string): never => {
  throw new Error(`Malformed portal theme response: ${field}`)
}

const record = (value: unknown, field: string): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : fail(field)

const text = (value: unknown, field: string): string =>
  typeof value === 'string' && value !== '' ? value : fail(field)

function pagesOf(value: unknown, field: string): PageTypeId[] {
  if (!Array.isArray(value)) return fail(field)
  return value.flatMap((page, index): PageTypeId[] => {
    if (typeof page !== 'string') return fail(`${field}[${index}]`)
    const known = PAGE_TYPE_IDS.find((id) => id === page)
    return known ? [known] : []
  })
}

function themeOf(value: unknown, field: string): ThemeSummary {
  const item = record(value, field)
  if (typeof item.live !== 'boolean') return fail(`${field}.live`)
  return {
    id: text(item.id, `${field}.id`),
    name: text(item.name, `${field}.name`),
    live: item.live,
    tokens: record(item.tokens, `${field}.tokens`) as Schemas.ThemeTokens,
    customisedPages: pagesOf(item.customised_pages, `${field}.customised_pages`),
  }
}

export function parseThemeList(raw: unknown): ThemeList {
  const body = record(raw, 'body')
  const active = body.active_theme_id
  if (active !== null && typeof active !== 'string') return fail('active_theme_id')
  if (!Array.isArray(body.items)) return fail('items')
  const themes = body.items.map((item, index) => themeOf(item, `items[${index}]`))
  return { defaultLive: !themes.some((theme) => theme.live), themes }
}

export const parseThemeRef = (raw: unknown): string => text(record(raw, 'body').id, 'id')

export function parseDeactivated(raw: unknown): null {
  record(raw, 'body')
  return null
}
