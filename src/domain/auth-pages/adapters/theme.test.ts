import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { DEFAULT_THEME, MODE_SURFACES } from '../data/theme'
import {
  contrastLabel,
  contrastRatio,
  luminanceOf,
  liveOf,
  normaliseHex,
  paletteView,
  pickThemeFields,
  pickTheme,
  themeFromTokens,
  tokensWithTheme,
} from './theme'

const view = (over: Partial<Schemas.ThemeView>): Schemas.ThemeView => ({
  id: 't1',
  name: 'Default',
  active: false,
  created_at: '',
  updated_at: '',
  tokens: {},
  ...over,
})

describe('theme adapter', () => {
  it('maps tokens to the UI theme, uppercases hex, keeps mock fields', () => {
    const tokens: Schemas.ThemeTokens = {
      colors: { primaryButton: '#0e7c66', pageBackground: '#eef6f3' },
      borders: { widgetRadius: 20 },
    }
    const theme = themeFromTokens(tokens, { ...DEFAULT_THEME, font: 'mono', mode: 'dark' })
    expect(theme).toMatchObject({
      c: '#0E7C66',
      bg: '#EEF6F3',
      card: DEFAULT_THEME.card,
      text: DEFAULT_THEME.text,
      radius: 20,
      font: 'mono',
      mode: 'dark',
      dark: null,
    })
  })

  it('reads the dark palette, falling back on dark surfaces and the light primary', () => {
    const theme = themeFromTokens(
      {
        colors: { primaryButton: '#0e7c66' },
        darkColors: { pageBackground: '#000011', bodyText: 'nope' },
      },
      DEFAULT_THEME
    )
    expect(theme.dark).toEqual({
      c: '#0E7C66',
      bg: '#000011',
      card: MODE_SURFACES.dark.card,
      text: MODE_SURFACES.dark.text,
    })
    expect(themeFromTokens({ darkColors: {} }, DEFAULT_THEME).dark).toEqual({
      c: DEFAULT_THEME.c,
      ...MODE_SURFACES.dark,
    })
  })

  it('falls back on defaults for empty tokens and invalid hex', () => {
    const theme = themeFromTokens({ colors: { primaryButton: 'red' } }, DEFAULT_THEME)
    expect(theme).toEqual(DEFAULT_THEME)
    expect(normaliseHex('#abc')).toBeUndefined()
  })

  it('merges a patch into tokens without losing other tokens', () => {
    const current: Schemas.ThemeTokens = {
      colors: { error: '#ff0000', primaryButton: '#000000' },
      fonts: { baseSize: 16 },
      borders: { widgetShadow: 'small', widgetBorderWeight: 2 },
    }
    const next = tokensWithTheme(current, { c: '#ffffff', radius: 12 })
    expect(next.colors).toMatchObject({
      error: '#ff0000',
      primaryButton: '#ffffff',
      primaryButtonLabel: '#000000',
    })
    expect(next.borders).toMatchObject({
      widgetShadow: 'small',
      widgetBorderWeight: 2,
      widgetRadius: 12,
      buttonRadius: 12,
      inputRadius: 12,
    })
    expect(next.fonts).toEqual({ baseSize: 16 })
  })

  it('leaves untouched keys alone', () => {
    const next = tokensWithTheme({ colors: { bodyText: '#111111' } }, { bg: '#222222' })
    expect(next.colors).toEqual({ bodyText: '#111111', pageBackground: '#222222' })
    expect(next.borders).toBeUndefined()
  })

  it('writes every palette field, links follow the primary colour', () => {
    const palette = { c: '#0E7C66', bg: '#EEF6F3', card: '#FFFFFF', text: '#221F27' }
    const next = tokensWithTheme({}, { ...palette, dark: null })
    expect(next.colors).toEqual({
      primaryButton: '#0E7C66',
      primaryButtonLabel: '#FFFFFF',
      links: '#0E7C66',
      pageBackground: '#EEF6F3',
      widgetBackground: '#FFFFFF',
      bodyText: '#221F27',
    })
    expect('darkColors' in next).toBe(false)
  })

  it('writes the dark palette into darkColors and keeps its other keys', () => {
    const current: Schemas.ThemeTokens = {
      colors: { error: '#ff0000' },
      darkColors: { error: '#aa0000', socialButtonLabel: '#123456' },
    }
    const dark = { c: '#FFFF00', bg: '#0F0E15', card: '#1A1820', text: '#F4F2F7' }
    const next = tokensWithTheme(current, { dark })
    expect(next.darkColors).toEqual({
      error: '#aa0000',
      socialButtonLabel: '#123456',
      primaryButton: '#FFFF00',
      primaryButtonLabel: '#000000',
      links: '#FFFF00',
      pageBackground: '#0F0E15',
      widgetBackground: '#1A1820',
      bodyText: '#F4F2F7',
    })
    expect(next.colors).toEqual({ error: '#ff0000' })
  })

  it('removes darkColors when the dark palette is null, keeps it when untouched', () => {
    const current: Schemas.ThemeTokens = { darkColors: { error: '#aa0000' } }
    expect('darkColors' in tokensWithTheme(current, { dark: null })).toBe(false)
    expect(tokensWithTheme(current, { c: '#000000' }).darkColors).toEqual({ error: '#aa0000' })
  })

  it('keeps unknown token keys at root and inside the palettes', () => {
    const current = {
      extra: { a: 1 },
      colors: { mystery: '#123456' },
      darkColors: { mystery: '#654321' },
      borders: { mystery: 3 },
    } as Schemas.ThemeTokens
    const next = tokensWithTheme(current, {
      c: '#000000',
      radius: 6,
      dark: { c: '#FFFFFF', ...MODE_SURFACES.dark },
    })
    expect(next).toMatchObject({
      extra: { a: 1 },
      colors: { mystery: '#123456', links: '#000000' },
      darkColors: { mystery: '#654321', links: '#FFFFFF' },
      borders: { mystery: 3, widgetRadius: 6 },
    })
  })

  it('round-trips a theme with and without a dark palette', () => {
    const dark = { c: '#FFFF00', bg: '#0F0E15', card: '#1A1820', text: '#F4F2F7' }
    const withDark = { ...DEFAULT_THEME, c: '#0E7C66', radius: 20, dark }
    const back = themeFromTokens(tokensWithTheme({}, pickThemeFields(withDark)), DEFAULT_THEME)
    expect(back).toEqual(withDark)
    const without = { ...withDark, dark: null }
    expect(themeFromTokens(tokensWithTheme({}, pickThemeFields(without)), DEFAULT_THEME)).toEqual(
      without
    )
  })

  it('shows the viewed palette', () => {
    const dark = { c: '#FFFF00', bg: '#0F0E15', card: '#1A1820', text: '#F4F2F7' }
    const theme = { ...DEFAULT_THEME, dark }
    expect(paletteView(theme)).toBe(theme)
    expect(paletteView({ ...theme, mode: 'dark' })).toMatchObject({ ...dark, radius: 12 })
    const bare = { ...DEFAULT_THEME, mode: 'dark' as const }
    expect(paletteView(bare)).toBe(bare)
  })

  it('derives a readable label colour', () => {
    expect(contrastLabel('#FFFFFF')).toBe('#000000')
    expect(contrastLabel('#5B3CE6')).toBe('#FFFFFF')
    expect(contrastLabel('#111827')).toBe('#FFFFFF')
  })

  it('picks Default (case-insensitive), then the active theme', () => {
    const a = view({ id: 'a', name: 'Autumn', active: true })
    const d = view({ id: 'd', name: 'default' })
    expect(pickTheme([a, d])?.id).toBe('d')
    expect(pickTheme([a])?.id).toBe('a')
    expect(pickTheme([view({ id: 'x', name: 'Other' })])).toBeNull()
  })

  it('computes the live state', () => {
    const active = view({ active: true })
    expect(liveOf(null, null).live).toBe('draft')
    expect(liveOf(view({}), null).live).toBe('draft')
    expect(liveOf(active, null).live).toBe('live')
    expect(liveOf(active, { phase: 'Applied', revision: 1 }).live).toBe('live')
    expect(liveOf(active, { phase: 'Pending', revision: 2 })).toEqual({
      live: 'changed',
      syncing: true,
      failure: null,
    })
    expect(liveOf(active, { phase: 'Failed', message: 'boom', revision: 2 })).toEqual({
      live: 'changed',
      syncing: false,
      failure: 'boom',
    })
  })

  it('keeps only the API-backed fields of a draft', () => {
    expect(
      pickThemeFields({ c: '#111111', font: 'mono', mode: 'dark', radius: 6, dark: null })
    ).toEqual({
      c: '#111111',
      radius: 6,
      dark: null,
    })
  })
})

describe('contrastLabel', () => {
  const ratio = (hex: string, label: string) => contrastRatio(luminanceOf(hex), luminanceOf(label))

  it('picks black on #00AA55, the higher WCAG contrast', () => {
    expect(contrastLabel('#00AA55')).toBe('#000000')
    expect(ratio('#00AA55', '#000000')).toBeGreaterThan(ratio('#00AA55', '#FFFFFF'))
  })

  it('picks white on dark colours and black on light ones', () => {
    expect(contrastLabel('#0E7C66')).toBe('#FFFFFF')
    expect(contrastLabel('#112233')).toBe('#FFFFFF')
    expect(contrastLabel('#EEF6F3')).toBe('#000000')
    expect(contrastLabel('#FFFF00')).toBe('#000000')
  })

  it('always returns the label with the higher ratio', () => {
    for (const hex of ['#777777', '#808080', '#767676', '#FF5500', '#3366CC']) {
      const label = contrastLabel(hex)
      const other = label === '#000000' ? '#FFFFFF' : '#000000'
      expect(ratio(hex, label)).toBeGreaterThanOrEqual(ratio(hex, other))
    }
  })
})
