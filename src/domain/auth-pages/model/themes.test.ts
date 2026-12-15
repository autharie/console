import { describe, expect, it } from 'vitest'

import { DEFAULT_THEME } from '../data/theme'
import type { ThemeList, ThemeSummary } from '../types'
import {
  MAX_THEMES,
  checkThemeName,
  copyName,
  createdSummary,
  duplicateOf,
  customisedLabel,
  findTheme,
  isFull,
  themeCards,
  themeOf,
  withCreated,
  withLive,
  withPage,
  withRenamed,
  withTokens,
  withoutTheme,
} from './themes'

const theme = (over: Partial<ThemeSummary>): ThemeSummary => ({
  id: 'id',
  name: 'Theme',
  live: false,
  tokens: {},
  customisedPages: [],
  ...over,
})

const noel = theme({ id: 'noel', name: 'Noel', live: true, customisedPages: ['login', 'register'] })
const paques = theme({ id: 'paques', name: 'Paques' })

describe('themeCards', () => {
  it('@spec-themes-15 reads the default theme, then the themes by name', () => {
    const cards = themeCards({ defaultLive: false, themes: [paques, noel] })
    expect(cards.map((card) => [card.name, card.tags])).toEqual([
      ['FerrisKey default', ['Built-in']],
      ['Noel', ['Live']],
      ['Paques', []],
    ])
  })

  it('@spec-themes-15 gives the live theme no Activate and no Delete', () => {
    const cards = themeCards({ defaultLive: false, themes: [noel, paques] })
    expect(cards.map((card) => card.actions)).toEqual([
      ['view', 'activate'],
      ['edit', 'duplicate'],
      ['edit', 'duplicate', 'activate', 'delete'],
    ])
  })

  it('@spec-themes-16 marks the default theme live and keeps View without Activate', () => {
    const cards = themeCards({ defaultLive: true, themes: [{ ...noel, live: false }] })
    expect(cards[0]).toMatchObject({
      themeId: null,
      name: 'FerrisKey default',
      tags: ['Built-in', 'Live'],
      actions: ['view'],
    })
    expect(cards[1].tags).toEqual([])
  })

  it('counts the customised pages of a theme and none for the default theme', () => {
    const cards = themeCards({ defaultLive: false, themes: [noel] })
    expect(cards[0].summary).toBeNull()
    expect(cards[1].summary).toBe('2 of 14 pages customised')
    expect(customisedLabel(theme({}))).toBe('0 of 14 pages customised')
  })

  it('sorts names whatever their case', () => {
    const list: ThemeList = {
      defaultLive: true,
      themes: [theme({ id: 'b', name: 'beta' }), theme({ id: 'a', name: 'Alpha' })],
    }
    expect(themeCards(list).map((card) => card.themeId)).toEqual([null, 'a', 'b'])
  })
})

describe('copyName', () => {
  it('@spec-themes-18 numbers the copy past the first one', () => {
    expect(copyName([noel, theme({ id: 'c', name: 'Copy of Noel' })], noel)).toBe('Copy of Noel 2')
  })

  it('starts with "Copy of" and skips every taken number, whatever the case', () => {
    expect(copyName([noel], noel)).toBe('Copy of Noel')
    const taken = [noel, theme({ name: 'copy of noel' }), theme({ name: 'Copy of Noel 2' })]
    expect(copyName(taken, noel)).toBe('Copy of Noel 3')
  })

  it('stays within 80 characters', () => {
    const long = theme({ name: 'x'.repeat(80) })
    const first = copyName([long], long)
    expect(first).toHaveLength(80)
    expect(first.startsWith('Copy of x')).toBe(true)
    const second = copyName([long, theme({ name: first })], long)
    expect(second).toHaveLength(80)
    expect(second.endsWith(' 2')).toBe(true)
  })
})

describe('a new theme', () => {
  it('duplicates under the next free copy name', () => {
    expect(duplicateOf([noel], noel)).toEqual({ name: 'Copy of Noel', copyOf: noel })
  })

  it('starts from the default pages, or from the tokens and pages of its source', () => {
    expect(createdSummary('h', { name: 'Halloween', copyOf: null })).toEqual({
      id: 'h',
      name: 'Halloween',
      live: false,
      tokens: {},
      customisedPages: [],
    })
    const copy = createdSummary('c', {
      name: 'Copy of Noel',
      copyOf: { ...noel, tokens: { fonts: {} } },
    })
    expect(copy).toEqual({
      id: 'c',
      name: 'Copy of Noel',
      live: false,
      tokens: { fonts: {} },
      customisedPages: ['login', 'register'],
    })
  })
})

describe('checkThemeName', () => {
  it('trims the name', () => {
    expect(checkThemeName('  Halloween ', [noel])).toEqual({ ok: true, name: 'Halloween' })
  })

  it.each([
    ['an empty name', '   ', 'Give the theme a name.'],
    ['81 characters', 'x'.repeat(81), 'A theme name has at most 80 characters.'],
    ['a name taken in another case', 'noel', 'A theme with this name already exists.'],
  ])('refuses %s', (_case, name, message) => {
    expect(checkThemeName(name, [noel])).toEqual({ ok: false, message })
  })

  it('lets a theme keep its own name', () => {
    expect(checkThemeName('NOEL', [noel, paques], 'noel')).toEqual({ ok: true, name: 'NOEL' })
    expect(checkThemeName('Paques', [noel, paques], 'noel').ok).toBe(false)
  })
})

describe('isFull', () => {
  it('is full at 10 themes', () => {
    const themes = Array.from({ length: MAX_THEMES }, (_, i) => theme({ id: `t${i}` }))
    expect(isFull({ defaultLive: true, themes })).toBe(true)
    expect(isFull({ defaultLive: true, themes: themes.slice(1) })).toBe(false)
  })
})

describe('themeOf', () => {
  it('draws a theme in its own colours with the local font and palette mode', () => {
    const drawn = themeOf({ colors: { primaryButton: '#c2410c' } }, { font: 'mono', mode: 'dark' })
    expect(drawn).toEqual({ ...DEFAULT_THEME, c: '#C2410C', font: 'mono', mode: 'dark' })
    expect(themeOf({}, { font: 'roboto', mode: 'light' })).toEqual(DEFAULT_THEME)
  })

  it('finds a theme of the list', () => {
    const list: ThemeList = { defaultLive: false, themes: [noel, paques] }
    expect(findTheme(list, 'paques')).toBe(paques)
    expect(findTheme(list, 'gone')).toBeUndefined()
  })
})

describe('list updates', () => {
  const list: ThemeList = { defaultLive: false, themes: [noel, paques] }

  it('adds, renames and removes a theme', () => {
    const created = withCreated(list, theme({ id: 'h', name: 'Halloween' }))
    expect(created.themes.map((t) => t.id)).toEqual(['noel', 'paques', 'h'])
    expect(withRenamed(list, 'paques', 'Easter').themes[1].name).toBe('Easter')
    expect(withoutTheme(list, 'paques').themes).toEqual([noel])
  })

  it('moves the live flag, or gives it to the default theme', () => {
    const moved = withLive(list, 'paques')
    expect(moved.defaultLive).toBe(false)
    expect(moved.themes.map((t) => t.live)).toEqual([false, true])
    const back = withLive(list, null)
    expect(back.defaultLive).toBe(true)
    expect(back.themes.some((t) => t.live)).toBe(false)
  })

  it('marks a page saved or back to default, once', () => {
    const saved = withPage(list, 'paques', 'login', true)
    expect(saved.themes[1].customisedPages).toEqual(['login'])
    expect(withPage(saved, 'paques', 'login', true).themes[1].customisedPages).toEqual(['login'])
    expect(withPage(list, 'noel', 'login', false).themes[0].customisedPages).toEqual(['register'])
  })

  it('replaces the tokens of one theme', () => {
    const next = withTokens(list, 'noel', { colors: { primaryButton: '#000000' } })
    expect(next.themes[0].tokens).toEqual({ colors: { primaryButton: '#000000' } })
    expect(next.themes[1]).toBe(paques)
  })
})
