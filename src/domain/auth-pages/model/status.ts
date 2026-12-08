import type { AuthPage } from '../adapters/page-document'
import { PAGE_TYPES } from '../data/page-types'
import type { PageTypeId } from '../types'
import { seedTree } from './seed'
import { missingBlocks } from './tree'

export type PageStatus = { ready: boolean; label: string }

export const savedOf = (pages: ReadonlyArray<AuthPage>, type: PageTypeId) =>
  pages.find((page) => page.pageType === type)

export const treeOf = (pages: ReadonlyArray<AuthPage>, type: PageTypeId) =>
  savedOf(pages, type)?.document.tree ?? seedTree(type)

export function pageStatus(pages: ReadonlyArray<AuthPage>, type: PageTypeId): PageStatus {
  const missing = missingBlocks(type, treeOf(pages, type)).length
  return missing ? { ready: false, label: `${missing} missing` } : { ready: true, label: 'Ready' }
}

export const allPagesReady = (pages: ReadonlyArray<AuthPage>): boolean =>
  PAGE_TYPES.every((p) => pageStatus(pages, p.id).ready)
