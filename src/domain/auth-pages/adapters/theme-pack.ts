import type { Schemas } from '@/api/api.client'

import { seedDoc, seedTree } from '../model/seed'
import { PAGE_TYPE_IDS } from '../types'
import type { BlockNode, PageTypeId } from '../types'
import { loadedPageOf, type LoadedPage } from './page-document'

export type ThemePack = {
  id: string
  name: string
  tokens: Schemas.ThemeTokens
  live: boolean
  customisedPages: PageTypeId[]
  pages: Partial<Record<PageTypeId, LoadedPage>>
  omittedPages: PageTypeId[]
}

export type PackView =
  { kind: 'loading' } | { kind: 'pack'; pack: ThemePack } | { kind: 'per-page' }

export type PageSource =
  { kind: 'wait' } | { kind: 'tree'; tree: BlockNode[] } | { kind: 'request' }

const fail = (field: string): never => {
  throw new Error(`Malformed portal theme response: ${field}`)
}

const record = (value: unknown, field: string): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : fail(field)

const text = (value: unknown, field: string): string =>
  typeof value === 'string' && value !== '' ? value : fail(field)

const knownType = (value: string): PageTypeId | undefined =>
  PAGE_TYPE_IDS.find((id) => id === value)

function typesOf(value: unknown, field: string): PageTypeId[] {
  if (!Array.isArray(value)) return fail(field)
  return value.flatMap((page, index): PageTypeId[] => {
    if (typeof page !== 'string') return fail(`${field}[${index}]`)
    const known = knownType(page)
    return known ? [known] : []
  })
}

export function parseThemePack(raw: unknown): ThemePack {
  const body = record(raw, 'body')
  if (typeof body.live !== 'boolean') return fail('live')
  const trees = record(body.pages, 'pages')
  const pages: Partial<Record<PageTypeId, LoadedPage>> = {}
  for (const [key, tree] of Object.entries(trees)) {
    const pageType = knownType(key)
    if (pageType) pages[pageType] = loadedPageOf(pageType, tree)
  }
  return {
    id: text(body.id, 'id'),
    name: text(body.name, 'name'),
    tokens: record(body.tokens, 'tokens') as Schemas.ThemeTokens,
    live: body.live,
    customisedPages: typesOf(body.customised_pages, 'customised_pages'),
    pages,
    omittedPages: typesOf(body.omitted_pages, 'omitted_pages'),
  }
}

export function packPageEntries(pack: ThemePack): LoadedPage[] {
  return PAGE_TYPE_IDS.flatMap((pageType): LoadedPage[] => {
    const page = pack.pages[pageType]
    if (page) return [page]
    if (pack.omittedPages.includes(pageType) || pack.customisedPages.includes(pageType)) return []
    return [{ pageType, document: seedDoc(pageType), customised: false }]
  })
}

const without = (types: PageTypeId[], pageType: PageTypeId) =>
  types.filter((type) => type !== pageType)

export function packWithPage(pack: ThemePack, page: LoadedPage): ThemePack {
  const pages = { ...pack.pages }
  delete pages[page.pageType]
  const others = without(pack.customisedPages, page.pageType)
  const customised = page.customised ? [...others, page.pageType] : others
  return {
    ...pack,
    pages: page.customised ? { ...pages, [page.pageType]: page } : pages,
    customisedPages: PAGE_TYPE_IDS.filter((type) => customised.includes(type)),
    omittedPages: without(pack.omittedPages, page.pageType),
  }
}

export function packView(state: { data: ThemePack | undefined; failed: boolean }): PackView {
  if (state.data) return { kind: 'pack', pack: state.data }
  return state.failed ? { kind: 'per-page' } : { kind: 'loading' }
}

export function pageSource(
  view: PackView,
  pageType: PageTypeId,
  summaryPages: ReadonlyArray<PageTypeId>
): PageSource {
  if (view.kind === 'loading') return { kind: 'wait' }
  const saved = view.kind === 'pack' ? view.pack.pages[pageType] : undefined
  if (saved) return { kind: 'tree', tree: saved.document.tree }
  const customised =
    view.kind === 'pack'
      ? view.pack.customisedPages.includes(pageType)
      : summaryPages.includes(pageType)
  return customised ? { kind: 'request' } : { kind: 'tree', tree: seedTree(pageType) }
}
