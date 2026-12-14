import { PAGE_TYPE_IDS } from '../types'
import type { PageDoc, PageTypeId } from '../types'
import { fromFerriskey } from './ferriskey-tree'
import { seedDoc } from '../model/seed'

export type AuthPage = {
  pageType: PageTypeId
  document: PageDoc
}

export type LoadedPage = AuthPage & { customised: boolean }

const fail = (field: string): never => {
  throw new Error(`Malformed portal page response: ${field}`)
}

const record = (value: unknown, field: string): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : fail(field)

const pageTypeOf = (value: unknown, field: string): PageTypeId =>
  PAGE_TYPE_IDS.find((id) => id === value) ?? fail(field)

export function parseLoadedPage(raw: unknown): LoadedPage {
  const body = record(raw, 'body')
  const pageType = pageTypeOf(body.page_type, 'page_type')
  if (!Array.isArray(body.tree)) return fail('tree')
  if (body.tree.length === 0) return { pageType, document: seedDoc(pageType), customised: false }
  return { pageType, document: { tree: fromFerriskey(body.tree) }, customised: true }
}

export function parseSavedPage(raw: unknown): PageTypeId {
  return pageTypeOf(record(raw, 'body').page_type, 'page_type')
}
