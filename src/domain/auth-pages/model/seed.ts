import { DEFAULT_PRESETS } from '../data/page-types'
import { PRESETS } from '../data/presets'
import type { BlockNode, PageDoc, PageTypeId } from '../types'

export function seedTree(type: PageTypeId): BlockNode[] {
  return DEFAULT_PRESETS[type].flatMap((id) => PRESETS.find((p) => p.id === id)?.build() ?? [])
}

export const seedDoc = (type: PageTypeId): PageDoc => ({ tree: seedTree(type), va: 'center' })
