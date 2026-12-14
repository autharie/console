import type { Schemas } from '@/api/api.client'

import { MODE_SURFACES } from '../data/theme'
import type { AuthTheme, Palette } from '../types'

export type ThemeFields = Pick<AuthTheme, 'c' | 'bg' | 'card' | 'text' | 'radius' | 'dark'>

export const THEME_FIELD_KEYS = ['c', 'bg', 'card', 'text', 'radius', 'dark'] as const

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
  const light: Palette = {
    c: normaliseHex(colors?.primaryButton) ?? fallback.c,
    bg: normaliseHex(colors?.pageBackground) ?? fallback.bg,
    card: normaliseHex(colors?.widgetBackground) ?? fallback.card,
    text: normaliseHex(colors?.bodyText) ?? fallback.text,
  }
  const night = tokens.darkColors
  const dark: Palette | null = night
    ? {
        c: normaliseHex(night.primaryButton) ?? light.c,
        bg: normaliseHex(night.pageBackground) ?? MODE_SURFACES.dark.bg,
        card: normaliseHex(night.widgetBackground) ?? MODE_SURFACES.dark.card,
        text: normaliseHex(night.bodyText) ?? MODE_SURFACES.dark.text,
      }
    : null
  return {
    ...fallback,
    ...light,
    dark,
    radius: tokens.borders?.widgetRadius ?? fallback.radius,
  }
}

export const paletteView = (theme: AuthTheme): AuthTheme =>
  theme.mode === 'dark' && theme.dark ? { ...theme, ...theme.dark } : theme

export const pickThemeFields = (draft: Partial<AuthTheme>): Partial<ThemeFields> => {
  const out: Partial<ThemeFields> = {}
  for (const key of THEME_FIELD_KEYS) {
    const value = draft[key]
    if (value !== undefined) Object.assign(out, { [key]: value })
  }
  return out
}
