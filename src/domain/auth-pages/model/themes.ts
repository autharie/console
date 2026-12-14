import type { Schemas } from '@/api/api.client'

import { themeFromTokens } from '../adapters/theme'
import { DEFAULT_THEME } from '../data/theme'
import { PAGE_TYPE_IDS } from '../types'
import type { AuthTheme, PageTypeId, ThemeList, ThemeSummary } from '../types'

export const MAX_THEMES = 10
export const MAX_NAME = 80
export const DEFAULT_THEME_LABEL = 'FerrisKey default'
export const FULL_REASON = `A realm holds at most ${MAX_THEMES} themes. Delete one to add another.`

export const THEME_TABS = ['pages', 'appearance'] as const

export type ThemeTab = (typeof THEME_TABS)[number]

export type ThemeAction = 'view' | 'edit' | 'duplicate' | 'activate' | 'delete'

export type ThemeTag = 'Built-in' | 'Live'

export type ThemeCard = {
  themeId: string | null
  name: string
  tags: ThemeTag[]
  summary: string | null
  actions: ThemeAction[]
  theme: ThemeSummary | null
}

export type Look = Pick<AuthTheme, 'font' | 'mode'>

export type NewTheme = { name: string; copyOf: ThemeSummary | null }

export type NameCheck = { ok: true; name: string } | { ok: false; message: string }

export const customisedLabel = (theme: ThemeSummary): string =>
  `${theme.customisedPages.length} of ${PAGE_TYPE_IDS.length} pages customised`

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

const byName = (a: ThemeSummary, b: ThemeSummary) =>
  a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })

export function themeCards(list: ThemeList): ThemeCard[] {
  const builtIn: ThemeCard = {
    themeId: null,
    name: DEFAULT_THEME_LABEL,
    tags: list.defaultLive ? ['Built-in', 'Live'] : ['Built-in'],
    summary: null,
    actions: list.defaultLive ? ['view'] : ['view', 'activate'],
    theme: null,
  }
  const themes = [...list.themes].sort(byName).map((theme): ThemeCard => ({
    themeId: theme.id,
    name: theme.name,
    tags: theme.live ? ['Live'] : [],
    summary: customisedLabel(theme),
    actions: theme.live ? ['edit', 'duplicate'] : ['edit', 'duplicate', 'activate', 'delete'],
    theme,
  }))
  return [builtIn, ...themes]
}

const fit = (base: string, suffix: string) =>
  `${base.slice(0, MAX_NAME - suffix.length).trimEnd()}${suffix}`

export function copyName(themes: ReadonlyArray<ThemeSummary>, source: ThemeSummary): string {
  const base = `Copy of ${source.name}`
  for (let n = 1; n <= themes.length + 1; n += 1) {
    const candidate = fit(base, n === 1 ? '' : ` ${n}`)
    if (!themes.some((theme) => sameName(theme.name, candidate))) return candidate
  }
  return fit(base, ` ${themes.length + 2}`)
}

export const duplicateOf = (
  themes: ReadonlyArray<ThemeSummary>,
  source: ThemeSummary
): NewTheme => ({ name: copyName(themes, source), copyOf: source })

export const createdSummary = (id: string, theme: NewTheme): ThemeSummary => ({
  id,
  name: theme.name,
  live: false,
  tokens: theme.copyOf?.tokens ?? {},
  customisedPages: theme.copyOf ? [...theme.copyOf.customisedPages] : [],
})

export function checkThemeName(
  raw: string,
  themes: ReadonlyArray<ThemeSummary>,
  selfId?: string
): NameCheck {
  const name = raw.trim()
  if (!name) return { ok: false, message: 'Give the theme a name.' }
  if ([...name].length > MAX_NAME) {
    return { ok: false, message: `A theme name has at most ${MAX_NAME} characters.` }
  }
  if (themes.some((theme) => theme.id !== selfId && sameName(theme.name, name))) {
    return { ok: false, message: 'A theme with this name already exists.' }
  }
  return { ok: true, name }
}

export const isFull = (list: ThemeList): boolean => list.themes.length >= MAX_THEMES

export const findTheme = (list: ThemeList, id: string): ThemeSummary | undefined =>
  list.themes.find((theme) => theme.id === id)

export const themeOf = (tokens: Schemas.ThemeTokens, look: Look): AuthTheme =>
  themeFromTokens(tokens, { ...DEFAULT_THEME, ...look })

const mapTheme = (
  list: ThemeList,
  id: string,
  update: (theme: ThemeSummary) => ThemeSummary
): ThemeList => ({
  ...list,
  themes: list.themes.map((theme) => (theme.id === id ? update(theme) : theme)),
})

export const withCreated = (list: ThemeList, theme: ThemeSummary): ThemeList => ({
  ...list,
  themes: [...list.themes, theme],
})

export const withRenamed = (list: ThemeList, id: string, name: string): ThemeList =>
  mapTheme(list, id, (theme) => ({ ...theme, name }))

export const withoutTheme = (list: ThemeList, id: string): ThemeList => ({
  ...list,
  themes: list.themes.filter((theme) => theme.id !== id),
})

export const withLive = (list: ThemeList, id: string | null): ThemeList => ({
  defaultLive: id === null,
  themes: list.themes.map((theme) =>
    theme.live === (theme.id === id) ? theme : { ...theme, live: theme.id === id }
  ),
})

const withPageType = (pages: PageTypeId[], pageType: PageTypeId, saved: boolean): PageTypeId[] => {
  if (!saved) return pages.filter((page) => page !== pageType)
  return pages.includes(pageType) ? pages : [...pages, pageType]
}

export const withPage = (
  list: ThemeList,
  themeId: string,
  pageType: PageTypeId,
  saved: boolean
): ThemeList =>
  mapTheme(list, themeId, (theme) => ({
    ...theme,
    customisedPages: withPageType(theme.customisedPages, pageType, saved),
  }))

export const withTokens = (list: ThemeList, id: string, tokens: Schemas.ThemeTokens): ThemeList =>
  mapTheme(list, id, (theme) => ({ ...theme, tokens }))
