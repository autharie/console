import type { Schemas } from '@/api/api.client'

import { DEFAULT_THEME } from '../data/theme'
import { seedTree } from '../model/seed'
import type { NewTheme } from '../model/themes'
import { PAGE_TYPE_IDS } from '../types'
import type { BlockNode, Palette, PageTypeId } from '../types'
import { toFerriskey, type FerriskeyNode } from './ferriskey-tree'
import { contrastLabel, themeFromTokens, type ThemeFields } from './theme'

export type PageFill = Record<PageTypeId, FerriskeyNode[]>

export type UpdateOperation = {
  type: 'portal_themes.update'
  theme_id: string
  name?: string
  tokens?: Schemas.ThemeTokens
  remove_dark_palette?: boolean
}

export type ActivateOperation = {
  type: 'portal_themes.activate'
  theme_id: string
  fill?: Partial<PageFill>
}

export type CreateOperation = {
  type: 'portal_themes.create'
  name: string
  tokens?: Schemas.ThemeTokens
  copy_of?: string
}

export type ThemeOperation =
  | { type: 'portal_themes.list' }
  | CreateOperation
  | UpdateOperation
  | { type: 'portal_themes.delete'; theme_id: string }
  | ActivateOperation
  | { type: 'portal_themes.deactivate' }
  | { type: 'portal_themes.get'; theme_id: string }
  | { type: 'portal_pages.get'; theme_id: string; page_type: PageTypeId }
  | { type: 'portal_pages.put'; theme_id: string; page_type: PageTypeId; tree: FerriskeyNode[] }

export type AppearancePatch = { tokens: Schemas.ThemeTokens; removeDarkPalette: boolean }

export const listOperation = (): ThemeOperation => ({ type: 'portal_themes.list' })

export const createOperation = (theme: NewTheme): CreateOperation => ({
  type: 'portal_themes.create',
  name: theme.name,
  ...(theme.copyOf ? { copy_of: theme.copyOf.id } : {}),
})

export const renameOperation = (themeId: string, name: string): UpdateOperation => ({
  type: 'portal_themes.update',
  theme_id: themeId,
  name,
})

export const deleteOperation = (themeId: string): ThemeOperation => ({
  type: 'portal_themes.delete',
  theme_id: themeId,
})

export const defaultFill = (): PageFill =>
  Object.fromEntries(PAGE_TYPE_IDS.map((type) => [type, toFerriskey(seedTree(type))])) as PageFill

export const activateOperation = (themeId: string): ActivateOperation & { fill: PageFill } => ({
  type: 'portal_themes.activate',
  theme_id: themeId,
  fill: defaultFill(),
})

export const deactivateOperation = (): ThemeOperation => ({ type: 'portal_themes.deactivate' })

export const themeGetOperation = (themeId: string): ThemeOperation => ({
  type: 'portal_themes.get',
  theme_id: themeId,
})

export const pageGetOperation = (themeId: string, pageType: PageTypeId): ThemeOperation => ({
  type: 'portal_pages.get',
  theme_id: themeId,
  page_type: pageType,
})

export const pagePutOperation = (
  themeId: string,
  pageType: PageTypeId,
  tree: BlockNode[]
): ThemeOperation => ({
  type: 'portal_pages.put',
  theme_id: themeId,
  page_type: pageType,
  tree: toFerriskey(tree),
})

function paletteChanges(from: Palette | null, to: Palette): Schemas.ThemeColors {
  const colors: Schemas.ThemeColors = {}
  if (from?.c !== to.c) {
    colors.primaryButton = to.c
    colors.primaryButtonLabel = contrastLabel(to.c)
    colors.links = to.c
  }
  if (from?.bg !== to.bg) colors.pageBackground = to.bg
  if (from?.card !== to.card) colors.widgetBackground = to.card
  if (from?.text !== to.text) colors.bodyText = to.text
  return colors
}

const filled = (group: object) => Object.keys(group).length > 0

export function appearancePatch(stored: Schemas.ThemeTokens, edited: ThemeFields): AppearancePatch {
  const shown = themeFromTokens(stored, DEFAULT_THEME)
  const colors = paletteChanges(shown, edited)
  const darkColors = edited.dark ? paletteChanges(shown.dark, edited.dark) : {}
  const radius = edited.radius
  const borders: Schemas.ThemeBorders =
    shown.radius === radius
      ? {}
      : { widgetRadius: radius, buttonRadius: radius, inputRadius: radius }
  return {
    tokens: {
      ...(filled(colors) ? { colors } : {}),
      ...(filled(darkColors) ? { darkColors } : {}),
      ...(filled(borders) ? { borders } : {}),
    },
    removeDarkPalette: Boolean(stored.darkColors) && edited.dark === null,
  }
}

export const hasChanges = (patch: AppearancePatch): boolean =>
  patch.removeDarkPalette || filled(patch.tokens)

export const appearanceOperation = (themeId: string, patch: AppearancePatch): UpdateOperation => ({
  type: 'portal_themes.update',
  theme_id: themeId,
  ...(filled(patch.tokens) ? { tokens: patch.tokens } : {}),
  ...(patch.removeDarkPalette ? { remove_dark_palette: true } : {}),
})

const GROUPS = ['colors', 'darkColors', 'fonts', 'borders', 'spacing'] as const

export function mergeTokens(
  stored: Schemas.ThemeTokens,
  patch: AppearancePatch
): Schemas.ThemeTokens {
  const next: Record<string, unknown> = { ...stored }
  for (const group of GROUPS) {
    const changes = patch.tokens[group]
    if (changes) next[group] = { ...stored[group], ...changes }
  }
  if (patch.removeDarkPalette) delete next.darkColors
  return next as Schemas.ThemeTokens
}
