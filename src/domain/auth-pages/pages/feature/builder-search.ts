import { asOneOf } from '@/lib/search'

import type { Device } from '../ui/devices'
import type { LeftTab } from '../ui/builder-left'

export type Pane = 'left' | 'canvas' | 'right'

export type BuilderSearch = {
  left?: LeftTab
  dev?: Device
  preview?: 1
  pane?: Pane
}

export function parseBuilderSearch(raw: Record<string, unknown>): BuilderSearch {
  const left = asOneOf(raw.left, ['blocks', 'presets', 'tree'] as const, 'blocks')
  const dev = asOneOf(raw.dev, ['desktop', 'tablet', 'mobile'] as const, 'desktop')
  const pane = asOneOf(raw.pane, ['left', 'right'] as const)
  const preview = raw.preview === 1 || raw.preview === '1' || raw.preview === true ? 1 : undefined
  return {
    ...(left ? { left } : {}),
    ...(dev ? { dev } : {}),
    ...(preview ? { preview } : {}),
    ...(pane ? { pane } : {}),
  }
}

export const searchParamsOf = (search: BuilderSearch): Record<string, string> =>
  Object.fromEntries(
    Object.entries(search)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, String(v)])
  )
