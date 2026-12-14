import { describe, expect, it } from 'vitest'

import { seedTree } from '../model/seed'
import { toFerriskey, type FerriskeyNode } from './ferriskey-tree'
import { loadedPageOf } from './page-document'
import type { BlockNode } from '../types'
import {
  packPageEntries,
  packView,
  packWithPage,
  pageSource,
  parseThemePack,
  type ThemePack,
} from './theme-pack'
import { themeGetOperation } from './theme-request'

const shape = (tree: BlockNode[]): unknown => {
  const walk = (nodes: FerriskeyNode[]): unknown[] =>
    nodes.map((n) => ({ type: n.type, props: n.props, children: walk(n.children) }))
  return walk(toFerriskey(tree))
}

const wire = (over: Record<string, unknown> = {}) => ({
  id: 'noel',
  name: 'Noel',
  tokens: { colors: { primaryButton: '#C2410C' } },
  live: false,
  customised_pages: ['login', 'consent'],
  pages: { login: toFerriskey(seedTree('login')) },
  omitted_pages: ['consent'],
  ...over,
})

const pack = (over: Partial<ThemePack> = {}): ThemePack => ({
  ...parseThemePack(wire()),
  ...over,
})

describe('themeGetOperation', () => {
  it('names the theme', () => {
    expect(themeGetOperation('noel')).toEqual({ type: 'portal_themes.get', theme_id: 'noel' })
  })
})

describe('parseThemePack', () => {
  it('reads a whole theme', () => {
    const read = parseThemePack(wire())
    expect(read).toMatchObject({
      id: 'noel',
      name: 'Noel',
      live: false,
      tokens: { colors: { primaryButton: '#C2410C' } },
      customisedPages: ['login', 'consent'],
      omittedPages: ['consent'],
    })
    expect(Object.keys(read.pages)).toEqual(['login'])
    expect(read.pages.login?.customised).toBe(true)
  })

  it('unwraps the page frame like a single page', () => {
    const tree = toFerriskey(seedTree('login'))
    expect(shape(parseThemePack(wire()).pages.login?.document.tree ?? [])).toEqual(
      shape(loadedPageOf('login', tree).document.tree)
    )
  })

  it('ignores unknown page types', () => {
    const read = parseThemePack(
      wire({
        customised_pages: ['login', 'nope'],
        pages: { login: toFerriskey(seedTree('login')), nope: [] },
        omitted_pages: ['nope'],
      })
    )
    expect(Object.keys(read.pages)).toEqual(['login'])
    expect(read.customisedPages).toEqual(['login'])
    expect(read.omittedPages).toEqual([])
  })

  it.each([
    ['not an object', undefined],
    ['a missing id', wire({ id: '' })],
    ['a missing name', wire({ name: undefined })],
    ['tokens that are not an object', wire({ tokens: [] })],
    ['a live that is not a boolean', wire({ live: 'yes' })],
    ['customised pages that are not a list', wire({ customised_pages: 'login' })],
    ['a customised page that is not a string', wire({ customised_pages: [1] })],
    ['pages that are not an object', wire({ pages: [] })],
    ['omitted pages missing', wire({ omitted_pages: undefined })],
    ['a tree that is not a list', wire({ pages: { login: {} } })],
  ])('rejects %s', (_name, body) => {
    expect(() => parseThemePack(body)).toThrow('Malformed portal')
  })
})

describe('packPageEntries', () => {
  it('serves login from the pack, defaults for the rest, nothing for omitted pages', () => {
    const source = pack()
    const entries = packPageEntries(source)
    const byType = Object.fromEntries(entries.map((entry) => [entry.pageType, entry]))
    expect(byType.login?.customised).toBe(true)
    expect(byType.login).toBe(source.pages.login)
    expect(byType.consent).toBeUndefined()
    expect(byType.totp?.customised).toBe(false)
    expect(shape(byType.totp?.document.tree ?? [])).toEqual(shape(seedTree('totp')))
  })
})

describe('packWithPage', () => {
  const saved = loadedPageOf('consent', toFerriskey(seedTree('consent')))
  const reset = { ...loadedPageOf('login', []), customised: false }

  it('adds a saved page and drops it from the omitted ones', () => {
    const next = packWithPage(pack(), saved)
    expect(next.pages.consent).toBe(saved)
    expect(next.omittedPages).toEqual([])
    expect(next.customisedPages).toEqual(['login', 'consent'])
  })

  it('adds a page that was not customised', () => {
    const page = loadedPageOf('totp', toFerriskey(seedTree('totp')))
    const next = packWithPage(pack(), page)
    expect(next.customisedPages).toEqual(['login', 'totp', 'consent'])
    expect(next.pages.totp).toBe(page)
    expect(next.omittedPages).toEqual(['consent'])
  })

  it('replaces a page already in the pack', () => {
    const page = loadedPageOf('login', toFerriskey(seedTree('totp')))
    const next = packWithPage(pack(), page)
    expect(next.pages.login).toBe(page)
    expect(next.customisedPages).toEqual(['login', 'consent'])
  })

  it('removes a page that is no longer customised', () => {
    const next = packWithPage(pack(), reset)
    expect(next.pages.login).toBeUndefined()
    expect(next.customisedPages).toEqual(['consent'])
  })

  it('does not change the pack it is given', () => {
    const before = pack()
    packWithPage(before, saved)
    expect(before.omittedPages).toEqual(['consent'])
  })
})

describe('pageSource', () => {
  const summary = ['login', 'totp'] as const

  it('waits for the pack', () => {
    const view = packView({ data: undefined, failed: false })
    expect(pageSource(view, 'login', summary)).toEqual({ kind: 'wait' })
  })

  it('draws a page of the pack from the pack', () => {
    const view = packView({ data: pack(), failed: false })
    expect(pageSource(view, 'login', summary).kind).toBe('tree')
  })

  it('draws a page the pack says is not customised as the default', () => {
    const view = packView({ data: pack(), failed: false })
    const source = pageSource(view, 'totp', summary)
    expect(source.kind).toBe('tree')
    expect(source.kind === 'tree' && shape(source.tree)).toEqual(shape(seedTree('totp')))
  })

  it('asks for an omitted page', () => {
    const view = packView({ data: pack(), failed: false })
    expect(pageSource(view, 'consent', summary)).toEqual({ kind: 'request' })
  })

  it('falls back to one request per saved page when the pack failed', () => {
    const view = packView({ data: undefined, failed: true })
    expect(pageSource(view, 'login', summary)).toEqual({ kind: 'request' })
    expect(pageSource(view, 'totp', summary)).toEqual({ kind: 'request' })
    expect(pageSource(view, 'consent', summary).kind).toBe('tree')
  })
})
