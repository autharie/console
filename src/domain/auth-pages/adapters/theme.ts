import type { Schemas } from '@/api/api.client'

import type { AuthTheme, PublishState } from '../types'

export type ThemeFields = Pick<AuthTheme, 'c' | 'bg' | 'card' | 'text' | 'radius'>

export const THEME_FIELD_KEYS = ['c', 'bg', 'card', 'text', 'radius'] as const

export const DEFAULT_THEME_NAME = 'Default'

const HEX = /^#[0-9a-f]{6}$/i
const LIGHT_LABEL = '#FFFFFF'
const DARK_LABEL = '#000000'
const FLARE = 0.05

export const normaliseHex = (value: string | null | undefined): string | undefined =>
  value && HEX.test(value) ? value.toUpperCase() : undefined

function channel(hex: string, start: number): number {
  const value = parseInt(hex.slice(start, start + 2), 16) / 255
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

export const luminanceOf = (hex: string): number =>
  0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5)

export const contrastRatio = (first: number, second: number): number =>
  (Math.max(first, second) + FLARE) / (Math.min(first, second) + FLARE)

export function contrastLabel(hex: string): string {
  const luminance = luminanceOf(hex)
  const withWhite = contrastRatio(luminance, 1)
  const withBlack = contrastRatio(luminance, 0)
  return withBlack > withWhite ? DARK_LABEL : LIGHT_LABEL
}

export function themeFromTokens(tokens: Schemas.ThemeTokens, fallback: AuthTheme): AuthTheme {
  const colors = tokens.colors
  return {
    ...fallback,
    c: normaliseHex(colors?.primaryButton) ?? fallback.c,
    bg: normaliseHex(colors?.pageBackground) ?? fallback.bg,
    card: normaliseHex(colors?.widgetBackground) ?? fallback.card,
    text: normaliseHex(colors?.bodyText) ?? fallback.text,
    radius: tokens.borders?.widgetRadius ?? fallback.radius,
  }
}

export function tokensWithTheme(
  current: Schemas.ThemeTokens,
  patch: Partial<ThemeFields>
): Schemas.ThemeTokens {
  const colors: Schemas.ThemeColors = { ...current.colors }
  const borders: Schemas.ThemeBorders = { ...current.borders }
  if (patch.c !== undefined) {
    colors.primaryButton = patch.c
    colors.primaryButtonLabel = contrastLabel(patch.c)
  }
  if (patch.bg !== undefined) colors.pageBackground = patch.bg
  if (patch.card !== undefined) colors.widgetBackground = patch.card
  if (patch.text !== undefined) colors.bodyText = patch.text
  if (patch.radius !== undefined) {
    borders.widgetRadius = patch.radius
    borders.buttonRadius = patch.radius
    borders.inputRadius = patch.radius
  }
  return {
    ...current,
    ...(Object.keys(colors).length ? { colors } : {}),
    ...(Object.keys(borders).length ? { borders } : {}),
  }
}

export function pickTheme(themes: ReadonlyArray<Schemas.ThemeView>): Schemas.ThemeView | null {
  const named = themes.find((t) => t.name.toLowerCase() === DEFAULT_THEME_NAME.toLowerCase())
  return named ?? themes.find((t) => t.active) ?? null
}

export type ThemeLive = { live: PublishState; syncing: boolean; failure: string | null }

export function liveOf(
  target: Schemas.ThemeView | null,
  state: Schemas.ThemeSync | null
): ThemeLive {
  if (!target?.active) return { live: 'draft', syncing: false, failure: null }
  if (!state || state.phase === 'Applied') return { live: 'live', syncing: false, failure: null }
  if (state.phase === 'Pending') return { live: 'changed', syncing: true, failure: null }
  return { live: 'changed', syncing: false, failure: state.message }
}

export const pickThemeFields = (draft: Partial<AuthTheme>): Partial<ThemeFields> => {
  const out: Partial<ThemeFields> = {}
  for (const key of THEME_FIELD_KEYS) {
    const value = draft[key]
    if (value !== undefined) Object.assign(out, { [key]: value })
  }
  return out
}
