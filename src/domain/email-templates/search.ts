import { asOneOf, asString, dropUndefined } from '@/lib/search'

import type { Device, LeftTab, Pane } from './types'

export type BuilderSearch = {
  dev?: 'tablet' | 'mobile'
  pv?: '1'
  lt?: 'presets' | 'tree'
  pane?: 'left' | 'right'
}

export function parseBuilderSearch(raw: Record<string, unknown>): BuilderSearch {
  return dropUndefined({
    dev: asOneOf(raw.dev, ['tablet', 'mobile'] as const),
    pv: asString(raw.pv) === '1' ? ('1' as const) : undefined,
    lt: asOneOf(raw.lt, ['presets', 'tree'] as const),
    pane: asOneOf(raw.pane, ['left', 'right'] as const),
  })
}

export const deviceOf = (search: BuilderSearch): Device => search.dev ?? 'desktop'
export const leftTabOf = (search: BuilderSearch): LeftTab => search.lt ?? 'blocks'
export const paneOf = (search: BuilderSearch): Pane => search.pane ?? 'canvas'

export function patchSearch(
  search: BuilderSearch,
  patch: { dev?: Device; pv?: boolean; lt?: LeftTab; pane?: Pane }
): Record<string, string> {
  const next: Record<string, string> = {}
  const dev = patch.dev ?? deviceOf(search)
  const lt = patch.lt ?? leftTabOf(search)
  const pane = patch.pane ?? paneOf(search)
  const pv = patch.pv ?? search.pv === '1'
  if (dev !== 'desktop') next.dev = dev
  if (lt !== 'blocks') next.lt = lt
  if (pane !== 'canvas') next.pane = pane
  if (pv) next.pv = '1'
  return next
}
