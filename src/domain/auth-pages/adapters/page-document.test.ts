import { describe, expect, it } from 'vitest'

import { toFerriskey, type FerriskeyNode } from './ferriskey-tree'
import { seedTree } from '../model/seed'
import { parseLoadedPage, parsePageList, parseSavedPage } from './page-document'

const shape = (nodes: FerriskeyNode[]): unknown[] =>
  nodes.map((n) => ({ type: n.type, props: n.props, children: shape(n.children) }))

describe('parsePageList', () => {
  it('reads the items', () => {
    expect(
      parsePageList({
        items: [
          { page_type: 'login', customised: true },
          { page_type: 'totp', customised: false },
        ],
      })
    ).toEqual([
      { pageType: 'login', customised: true },
      { pageType: 'totp', customised: false },
    ])
  })

  it('ignores a page type the console does not know', () => {
    expect(parsePageList({ items: [{ page_type: 'new_one', customised: true }] })).toEqual([])
  })

  it.each([
    ['not an object', null],
    ['an array', []],
    ['no items', {}],
    ['an item that is not an object', { items: [3] }],
    ['a customised flag that is not a boolean', { items: [{ page_type: 'login', customised: 1 }] }],
  ])('rejects %s', (_name, body) => {
    expect(() => parsePageList(body)).toThrow('Malformed portal page response')
  })
})

describe('parseLoadedPage', () => {
  it('opens the seed when the tree is empty', () => {
    const page = parseLoadedPage({ page_type: 'login', tree: [] })
    expect(page.customised).toBe(false)
    expect(page.pageType).toBe('login')
    expect(shape(toFerriskey(page.document.tree))).toEqual(shape(toFerriskey(seedTree('login'))))
  })

  it('converts a stored tree', () => {
    const tree = toFerriskey(seedTree('totp'))
    const page = parseLoadedPage({ page_type: 'totp', tree })
    expect(page.customised).toBe(true)
    expect(toFerriskey(page.document.tree)).toEqual(tree)
  })

  it.each([
    ['not an object', undefined],
    ['an unknown page type', { page_type: 'nope', tree: [] }],
    ['a missing tree', { page_type: 'login' }],
    ['a tree that is not an array', { page_type: 'login', tree: {} }],
  ])('rejects %s', (_name, body) => {
    expect(() => parseLoadedPage(body)).toThrow('Malformed portal page response')
  })

  it('names the field of a bad node', () => {
    expect(() => parseLoadedPage({ page_type: 'login', tree: [{ id: 'a' }] })).toThrow(
      'tree[0].type'
    )
  })
})

describe('parseSavedPage', () => {
  it('reads the page type', () => {
    expect(parseSavedPage({ page_type: 'consent' })).toBe('consent')
    expect(() => parseSavedPage({})).toThrow('Malformed')
  })
})
