import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { DEFAULT_THEME } from '../data/theme'
import {
  contrastLabel,
  contrastRatio,
  luminanceOf,
  liveOf,
  normaliseHex,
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
    expect(pickThemeFields({ c: '#111111', font: 'mono', mode: 'dark', radius: 6 })).toEqual({
      c: '#111111',
      radius: 6,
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
