import { describe, expect, it } from 'vitest'

import type { BlockNode, PageDoc } from '../types'
import { checkDocument, MAX_DEPTH, MAX_NODES } from './guard'

const node = (id: string, p: BlockNode['p'] = {}, c?: BlockNode[]): BlockNode => ({
  id,
  type: 'container',
  p,
  ...(c ? { c } : {}),
})

const doc = (tree: BlockNode[]): PageDoc => ({ va: 'center', tree })

const chain = (levels: number): BlockNode => {
  let inner = node(`n${levels}`)
  for (let level = levels - 1; level >= 1; level--) inner = node(`n${level}`, {}, [inner])
  return inner
}

describe('checkDocument', () => {
  it('accepts a small valid document', () => {
    expect(
      checkDocument(doc([node('a', { href: 'https://example.com', src: '/logo.png' })]))
    ).toBeNull()
  })

  it('accepts the limits', () => {
    expect(checkDocument(doc([chain(MAX_DEPTH)]))).toBeNull()
    const flat = Array.from({ length: MAX_NODES }, (_, i) => node(`n${i}`))
    expect(checkDocument(doc(flat))).toBeNull()
  })

  it('rejects more than 400 nodes', () => {
    const flat = Array.from({ length: MAX_NODES + 1 }, (_, i) => node(`n${i}`))
    expect(checkDocument(doc(flat))).toContain('400')
  })

  it('rejects a tree deeper than 12 levels and names the path', () => {
    expect(checkDocument(doc([chain(MAX_DEPTH + 1)]))).toContain('deeper than 12')
  })

  it.each([
    'http://example.com',
    'javascript:alert(1)',
    'data:image/png;base64,AA',
    '//evil.com',
    'logo.png',
  ])('rejects href %s', (href) => {
    expect(checkDocument(doc([node('a', {}, [node('b', { href })])]))).toBe(
      'tree[0].c[0].p.href is not an https URL or a path'
    )
  })

  it('rejects an unsafe src', () => {
    expect(checkDocument(doc([node('a', { src: 'data:image/png;base64,AA' })]))).toBe(
      'tree[0].p.src is not an https URL or a path'
    )
  })

  it('rejects a duplicate or malformed id', () => {
    expect(checkDocument(doc([node('a'), node('a')]))).toContain('used twice')
    expect(checkDocument(doc([node('a b')]))).toContain('tree[0].id')
    expect(checkDocument(doc([node('')]))).toContain('tree[0].id')
  })

  it('rejects long or control-character content', () => {
    expect(checkDocument(doc([{ ...node('a'), content: 'x'.repeat(2001) }]))).toContain('content')
    expect(checkDocument(doc([{ ...node('a'), content: 'a\u0000b' }]))).toContain('control')
    expect(checkDocument(doc([{ ...node('a'), content: 'a\nb\tc' }]))).toBeNull()
  })

  it('rejects oversized props', () => {
    expect(checkDocument(doc([node('a', { color: 'x'.repeat(501) })]))).toContain('p.color')
    expect(checkDocument(doc([node('a', { gap: Number.NaN })]))).toContain('p.gap')
    expect(checkDocument(doc([node('a', { list: Array(51).fill('a') })]))).toContain('p.list')
    expect(checkDocument(doc([node('a', { list: ['x'.repeat(201)] })]))).toContain('p.list[0]')
  })
})
