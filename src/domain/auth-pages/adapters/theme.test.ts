import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { DEFAULT_THEME, MODE_SURFACES } from '../data/theme'
import {
  contrastLabel,
  contrastRatio,
  luminanceOf,
  normaliseHex,
  paletteView,
  pickThemeFields,
  themeFromTokens,
} from './theme'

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
