import { describe, expect, it } from 'vitest'

import { parseDeactivated, parseThemeList, parseThemeRef } from './theme-list'

const item = (over: Record<string, unknown>) => ({
  id: 'noel',
  name: 'Noel',
  tokens: { colors: { primaryButton: '#C2410C' } },
  live: false,
  customised_pages: [],
  ...over,
})

describe('parseThemeList', () => {
  it('reads the themes and the live one', () => {
    const list = parseThemeList({
      active_theme_id: 'noel',
      items: [
        item({ live: true, customised_pages: ['login', 'forgot_password'] }),
        item({ id: 'paques', name: 'Paques', tokens: {} }),
      ],
    })
    expect(list).toEqual({
      defaultLive: false,
      themes: [
        {
          id: 'noel',
          name: 'Noel',
          live: true,
          tokens: { colors: { primaryButton: '#C2410C' } },
          customisedPages: ['login', 'forgot_password'],
        },
        { id: 'paques', name: 'Paques', live: false, tokens: {}, customisedPages: [] },
      ],
    })
  })

  it('leaves the default theme live when no theme is', () => {
    const list = parseThemeList({ active_theme_id: null, items: [item({})] })
    expect(list.defaultLive).toBe(true)
    expect(parseThemeList({ active_theme_id: null, items: [] })).toEqual({
      defaultLive: true,
      themes: [],
    })
  })

  it('ignores a page type the console does not know', () => {
    const list = parseThemeList({
      active_theme_id: null,
      items: [item({ customised_pages: ['login', 'new_one'] })],
    })
    expect(list.themes[0].customisedPages).toEqual(['login'])
  })

  it.each([
    ['not an object', null],
    ['no items', { active_theme_id: null }],
    ['an active id that is not a string', { active_theme_id: 3, items: [] }],
    ['an item that is not an object', { active_theme_id: null, items: [3] }],
    ['an item without id', { active_theme_id: null, items: [item({ id: undefined })] }],
    ['a name that is not a string', { active_theme_id: null, items: [item({ name: 1 })] }],
    ['tokens that are not an object', { active_theme_id: null, items: [item({ tokens: [] })] }],
    ['a live flag that is not a boolean', { active_theme_id: null, items: [item({ live: 1 })] }],
    [
      'customised pages that are not a list',
      { active_theme_id: null, items: [item({ customised_pages: 'login' })] },
    ],
    [
      'a customised page that is not a string',
      { active_theme_id: null, items: [item({ customised_pages: [1] })] },
    ],
  ])('rejects %s', (_name, body) => {
    expect(() => parseThemeList(body)).toThrow('Malformed portal theme response')
  })

  it('names the field that is wrong', () => {
    expect(() => parseThemeList({ active_theme_id: null, items: [item({ live: 'yes' })] })).toThrow(
      'items[0].live'
    )
  })
})

describe('parseThemeRef', () => {
  it('reads the id', () => {
    expect(parseThemeRef({ id: 'noel' })).toBe('noel')
    expect(() => parseThemeRef({})).toThrow('Malformed portal theme response: id')
    expect(() => parseThemeRef({ id: '' })).toThrow('Malformed portal theme response: id')
  })
})

describe('parseDeactivated', () => {
  it('accepts an empty object', () => {
    expect(parseDeactivated({})).toBeNull()
    expect(() => parseDeactivated('ok')).toThrow('Malformed portal theme response: body')
  })
})
