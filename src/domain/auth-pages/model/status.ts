import type { PageSummary } from '../adapters/page-document'
import { PAGE_TYPES } from '../data/page-types'
import type { PageTypeId } from '../types'
import { seedTree } from './seed'
import { missingBlocks } from './tree'

export type PageStatus = { ready: boolean; label: string }

export const summaryOf = (pages: ReadonlyArray<PageSummary>, type: PageTypeId) =>
  pages.find((page) => page.pageType === type)

export const isCustomised = (pages: ReadonlyArray<PageSummary>, type: PageTypeId): boolean =>
  summaryOf(pages, type)?.customised === true

export function pageStatus(pages: ReadonlyArray<PageSummary>, type: PageTypeId): PageStatus | null {
  if (isCustomised(pages, type)) return null
  const missing = missingBlocks(type, seedTree(type)).length
  return missing ? { ready: false, label: `${missing} missing` } : { ready: true, label: 'Ready' }
}

export const allPagesReady = (pages: ReadonlyArray<PageSummary>): boolean =>
  PAGE_TYPES.every((p) => pageStatus(pages, p.id)?.ready !== false)
