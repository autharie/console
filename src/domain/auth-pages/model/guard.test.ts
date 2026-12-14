import { describe, expect, it } from 'vitest'

import type { FerriskeyNode } from '../adapters/ferriskey-tree'
import type { BlockNode, PageDoc } from '../types'
import { checkDocument, checkTree, MAX_BYTES } from './guard'

const node = (
  id: string,
  props: Record<string, unknown> = {},
  children: FerriskeyNode[] = []
): FerriskeyNode => ({ id, type: 'container', props, styles: {}, children })

const chain = (levels: number): FerriskeyNode => {
  let inner = node(`n${levels}`)
  for (let level = levels - 1; level >= 1; level--) inner = node(`n${level}`, {}, [inner])
  return inner
}

describe('checkTree', () => {
  it('accepts a small valid tree', () => {
    expect(
      checkTree([node('a', { href: 'https://example.com', src: '/logo.png', gap: '12px' })])
    ).toBeNull()
  })

  it('sets no limit FerrisKey does not set', () => {
    expect(checkTree([chain(40)])).toBeNull()
    expect(checkTree(Array.from({ length: 1000 }, (_, i) => node(`n${i}`)))).toBeNull()
    expect(checkTree([node('a'), node('a')])).toBeNull()
    expect(checkTree([node('a', { href: 'mailto:help@example.com', src: 'logo.png' })])).toBeNull()
  })

  it('rejects a malformed id', () => {
    expect(checkTree([node('a b')])).toContain('tree[0].id')
    expect(checkTree([node('')])).toContain('tree[0].id')
    expect(checkTree([node('x'.repeat(65))])).toContain('tree[0].id')
  })

  it.each([
    ['a url', 'url(javascript:alert(1))x;'],
    ['a semicolon', 'red;'],
    ['a quote', '"red"'],
    ['a comment', '12px/*x'],
    ['a brace', '{}'],
    ['an unbalanced bracket', 'calc(1px'],
    ['an array', ['a']],
    ['a boolean', true],
  ])('rejects %s in a style prop', (_name, value) => {
    expect(checkTree([node('a', { gap: value })])).toBe(
      'tree[0].props.gap is not a plain CSS value'
    )
  })

  it('accepts plain CSS with var() and calc()', () => {
    expect(
      checkTree([node('a', { color: 'var(--fk-color, #d1d5db)', width: 'calc(100% - 8px)' })])
    ).toBeNull()
  })

  it('only restricts the listed style props', () => {
    expect(checkTree([node('a', { heading: 'Hello; "world"', items: ['a'] })])).toBeNull()
  })

  it('checks breakpoint overrides', () => {
    const bad: FerriskeyNode = { ...node('a'), breakpoints: { md: { gap: 'red;' } } }
    expect(checkTree([bad])).toBe('tree[0].breakpoints.md.gap is not a plain CSS value')
  })

  it('reaches into foreign subtrees', () => {
    const foreign = { ...node('a'), type: 'div', children: [node('b', { gap: 'red;' })] }
    expect(checkTree([foreign])).toContain('tree[0].children[0].props.gap')
  })

  it('rejects a tree over 128 KiB', () => {
    const big = node('a', { heading: 'x'.repeat(MAX_BYTES) })
    expect(checkTree([big])).toContain('128 KiB')
  })
})

describe('checkDocument', () => {
  const leaf = (over: Partial<BlockNode> = {}): BlockNode => ({
    id: 'a',
    type: 'container',
    p: {},
    c: [],
    ...over,
  })

  it('checks the tree as FerrisKey will see it', () => {
    const doc = (p: BlockNode['p']): PageDoc => ({ tree: [leaf({ p })] })
    expect(checkDocument(doc({ gap: 12, bg: '#fff' }))).toBeNull()
    expect(checkDocument(doc({ bg: 'red;' }))).toBe(
      'tree[0].children[0].props.backgroundColor is not a plain CSS value'
    )
  })

  it.each(['javascript:alert(1)', 'data:image/png;base64,AA', ' JavaScript:alert(1)'])(
    'rejects the link %s on a block the console edits',
    (href) => {
      const button: BlockNode = { id: 'b', type: 'button', p: { href } }
      expect(checkDocument({ tree: [leaf({ c: [button] })] })).toBe(
        'tree[0].children[0].href is not a web, mail or phone link'
      )
    }
  )

  it.each(['https://example.com', 'http://example.com', 'mailto:a@b.c', 'tel:+33', '/x', '#', 'x'])(
    'accepts the link %s',
    (href) => {
      const button: BlockNode = { id: 'b', type: 'button', p: { href } }
      expect(checkDocument({ tree: [button] })).toBeNull()
    }
  )

  it('checks a foreign node as written', () => {
    const raw = { id: 'f', type: 'div', props: { gap: 'red;' }, styles: {}, children: [] }
    expect(checkDocument({ tree: [{ id: 'f', type: 'foreign', p: {}, raw }] })).toContain(
      'props.gap'
    )
  })
})
