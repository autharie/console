import { PAGE_TYPES } from '../data/page-types'
import type { AuthPagesState, PageTypeId } from '../types'
import { seedTree } from './seed'
import { missingBlocks } from './tree'

export type PageStatus = { ready: boolean; label: string }

export const treeOf = (state: AuthPagesState, type: PageTypeId) =>
  state.docs[type]?.tree ?? seedTree(type)

export function pageStatus(state: AuthPagesState, type: PageTypeId): PageStatus {
  const missing = missingBlocks(type, treeOf(state, type)).length
  return missing ? { ready: false, label: `${missing} missing` } : { ready: true, label: 'Ready' }
}

export const allPagesReady = (state: AuthPagesState): boolean =>
  PAGE_TYPES.every((p) => pageStatus(state, p.id).ready)
