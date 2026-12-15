import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { DEFAULT_THEME, MODE_SURFACES } from '../data/theme'
import { seedTree } from '../model/seed'
import { duplicateOf } from '../model/themes'
import { PAGE_TYPE_IDS, type ThemeSummary } from '../types'
import { FRAME_ID, toFerriskey, type FerriskeyNode } from './ferriskey-tree'
import { contrastLabel, themeFromTokens } from './theme'
import {
  activateOperation,
  appearanceOperation,
  appearancePatch,
  createOperation,
  deactivateOperation,
  deleteOperation,
  hasChanges,
  listOperation,
  mergeTokens,
  pageGetOperation,
  pagePutOperation,
  renameOperation,
} from './theme-request'

const shape = (nodes: FerriskeyNode[]): unknown[] =>
  nodes.map((n) => ({ type: n.type, props: n.props, children: shape(n.children) }))

const summary = (id: string, name: string): ThemeSummary => ({
  id,
  name,
  live: false,
  tokens: {},
  customisedPages: [],
})

const stored: Schemas.ThemeTokens = {
  colors: {
    primaryButton: '#5b3ce6',
    primaryButtonLabel: '#FFFFFF',
    links: '#5B3CE6',
    pageBackground: '#F4F2F5',
    widgetBackground: '#FFFFFF',
    bodyText: '#221F27',
    error: '#AA0000',
  },
  borders: { widgetRadius: 12, buttonRadius: 12, inputRadius: 12, widgetShadow: 'small' },
  fonts: { baseSize: 16 },
}

const darkPalette = { c: '#FFFF00', bg: '#0F0E15', card: '#1A1820', text: '#F4F2F7' }

const shown = (tokens: Schemas.ThemeTokens) => themeFromTokens(tokens, DEFAULT_THEME)

describe('the theme requests', () => {
  it('lists, creates, renames, deletes and goes back to the default theme', () => {
    expect(listOperation()).toEqual({ type: 'portal_themes.list' })
    expect(createOperation({ name: 'Halloween', copyOf: null })).toEqual({
      type: 'portal_themes.create',
      name: 'Halloween',
    })
    expect(createOperation({ name: 'Halloween', copyOf: summary('noel', 'Noel') })).toEqual({
      type: 'portal_themes.create',
      name: 'Halloween',
      copy_of: 'noel',
    })
    expect(renameOperation('noel', 'Christmas')).toEqual({
      type: 'portal_themes.update',
      theme_id: 'noel',
      name: 'Christmas',
    })
    expect(deleteOperation('noel')).toEqual({ type: 'portal_themes.delete', theme_id: 'noel' })
    expect(deactivateOperation()).toEqual({ type: 'portal_themes.deactivate' })
  })

  it('@spec-themes-18 names the copy of a theme after the copies already there', () => {
    const noel = summary('noel', 'Noel')
    expect(createOperation(duplicateOf([noel, summary('c', 'Copy of Noel')], noel))).toEqual({
      type: 'portal_themes.create',
      name: 'Copy of Noel 2',
      copy_of: 'noel',
    })
  })

  it('@spec-themes-19 activates with the framed default model of the 14 pages', () => {
    const operation = activateOperation('noel')
    expect(operation.type).toBe('portal_themes.activate')
    expect(operation.theme_id).toBe('noel')
    const fill = operation.fill
    expect(Object.keys(fill).sort()).toEqual([...PAGE_TYPE_IDS].sort())
    expect(Object.keys(fill)).toHaveLength(14)
    for (const type of PAGE_TYPE_IDS) {
      const tree = fill[type]
      expect(tree).toHaveLength(1)
      expect(tree[0].id).toBe(FRAME_ID)
      expect(shape(tree)).toEqual(shape(toFerriskey(seedTree(type))))
    }
  })

  it('names the theme of a page', () => {
    expect(pageGetOperation('paques', 'login')).toEqual({
      type: 'portal_pages.get',
      theme_id: 'paques',
      page_type: 'login',
    })
    const tree = seedTree('login')
    expect(pagePutOperation('paques', 'login', tree)).toEqual({
      type: 'portal_pages.put',
      theme_id: 'paques',
      page_type: 'login',
      tree: toFerriskey(tree),
    })
  })
})

describe('appearancePatch', () => {
  it('@spec-themes-17 sends only the three tokens of the primary colour', () => {
    const patch = appearancePatch(stored, { ...shown(stored), c: '#C2410C' })
    const operation = appearanceOperation('noel', patch)
    expect(operation).toEqual({
      type: 'portal_themes.update',
      theme_id: 'noel',
      tokens: {
        colors: {
          primaryButton: '#C2410C',
          primaryButtonLabel: contrastLabel('#C2410C'),
          links: '#C2410C',
        },
      },
    })
    expect(Object.keys(operation.tokens?.colors ?? {}).sort()).toEqual([
      'links',
      'primaryButton',
      'primaryButtonLabel',
    ])
  })

  it('sends nothing when nothing changed, whatever the case of the stored colours', () => {
    const patch = appearancePatch(stored, shown(stored))
    expect(patch).toEqual({ tokens: {}, removeDarkPalette: false })
    expect(hasChanges(patch)).toBe(false)
    expect(appearanceOperation('noel', patch)).toEqual({
      type: 'portal_themes.update',
      theme_id: 'noel',
    })
  })

  it('sends one token per surface colour', () => {
    const patch = appearancePatch(stored, { ...shown(stored), bg: '#EEF6F3', text: '#111111' })
    expect(patch.tokens).toEqual({ colors: { pageBackground: '#EEF6F3', bodyText: '#111111' } })
    expect(hasChanges(patch)).toBe(true)
  })

  it('sends the three radii together', () => {
    const patch = appearancePatch(stored, { ...shown(stored), radius: 20 })
    expect(patch.tokens).toEqual({
      borders: { widgetRadius: 20, buttonRadius: 20, inputRadius: 20 },
    })
  })

  it('sends the six colour tokens of a dark palette that was added', () => {
    const patch = appearancePatch(stored, { ...shown(stored), dark: darkPalette })
    expect(patch).toEqual({
      tokens: {
        darkColors: {
          primaryButton: '#FFFF00',
          primaryButtonLabel: '#000000',
          links: '#FFFF00',
          pageBackground: '#0F0E15',
          widgetBackground: '#1A1820',
          bodyText: '#F4F2F7',
        },
      },
      removeDarkPalette: false,
    })
  })

  it('sends only what changed in an existing dark palette', () => {
    const withDark: Schemas.ThemeTokens = {
      ...stored,
      darkColors: { primaryButton: '#FFFF00', error: '#FF0000' },
    }
    const before = shown(withDark)
    expect(before.dark).toEqual({ ...MODE_SURFACES.dark, c: '#FFFF00' })
    const patch = appearancePatch(withDark, {
      ...before,
      dark: { ...darkPalette, card: '#222222' },
    })
    expect(patch.tokens).toEqual({ darkColors: { widgetBackground: '#222222' } })
  })

  it('asks to remove the dark palette when the stored one is dropped', () => {
    const withDark = { ...stored, darkColors: { primaryButton: '#FFFF00' } }
    const patch = appearancePatch(withDark, { ...shown(withDark), dark: null })
    expect(patch).toEqual({ tokens: {}, removeDarkPalette: true })
    expect(hasChanges(patch)).toBe(true)
    expect(appearanceOperation('noel', patch)).toEqual({
      type: 'portal_themes.update',
      theme_id: 'noel',
      remove_dark_palette: true,
    })
    expect(appearancePatch(stored, shown(stored)).removeDarkPalette).toBe(false)
  })
})

describe('mergeTokens', () => {
  it('merges key by key and keeps the tokens the screen does not set', () => {
    const patch = appearancePatch(stored, { ...shown(stored), c: '#C2410C', radius: 6 })
    const next = mergeTokens(stored, patch)
    expect(next.colors).toMatchObject({ error: '#AA0000', primaryButton: '#C2410C' })
    expect(next.borders).toEqual({
      widgetRadius: 6,
      buttonRadius: 6,
      inputRadius: 6,
      widgetShadow: 'small',
    })
    expect(next.fonts).toEqual({ baseSize: 16 })
  })

  it('keeps unknown keys at the root and inside the groups', () => {
    const current = {
      extra: { a: 1 },
      colors: { mystery: '#123456' },
      darkColors: { mystery: '#654321' },
    } as Schemas.ThemeTokens
    const next = mergeTokens(current, {
      tokens: { colors: { links: '#000000' }, darkColors: { links: '#FFFFFF' } },
      removeDarkPalette: false,
    })
    expect(next).toEqual({
      extra: { a: 1 },
      colors: { mystery: '#123456', links: '#000000' },
      darkColors: { mystery: '#654321', links: '#FFFFFF' },
    })
  })

  it('drops the dark palette when asked', () => {
    const next = mergeTokens(
      { ...stored, darkColors: { error: '#AA0000' } },
      {
        tokens: {},
        removeDarkPalette: true,
      }
    )
    expect('darkColors' in next).toBe(false)
    expect(next.colors).toEqual(stored.colors)
  })

  it('round-trips a theme with and without a dark palette', () => {
    const withDark = { ...DEFAULT_THEME, c: '#0E7C66', radius: 20, dark: darkPalette }
    const saved = mergeTokens({}, appearancePatch({}, withDark))
    expect(shown(saved)).toEqual(withDark)
    const without = { ...withDark, dark: null }
    expect(shown(mergeTokens(saved, appearancePatch(saved, without)))).toEqual(without)
  })
})
