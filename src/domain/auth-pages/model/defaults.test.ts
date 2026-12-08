import { describe, expect, it } from 'vitest'

import { PRESETS } from '../data/presets'
import { BLOCK_TYPES } from '../types'
import { PAGE_TYPE_IDS } from '../types'
import { createNode } from './create-node'
import { setPropOrClear } from './doc-ops'
import { checkDocument } from './guard'
import { seedDoc } from './seed'

describe('defaults pass the guard', () => {
  it.each(PRESETS.map((p) => [p.id, p] as const))('preset %s', (_id, preset) => {
    expect(checkDocument({ va: 'center', tree: preset.build() })).toBeNull()
  })

  it.each(BLOCK_TYPES.map((t) => [t] as const))('new %s block', (type) => {
    expect(checkDocument({ va: 'center', tree: [createNode(type)] })).toBeNull()
  })

  it.each(PAGE_TYPE_IDS.map((t) => [t] as const))('seed of %s', (type) => {
    expect(checkDocument(seedDoc(type))).toBeNull()
  })
})

describe('setPropOrClear', () => {
  it('removes href and src when emptied and keeps other props', () => {
    const node = createNode('button')
    const doc = { va: 'center' as const, tree: [node] }
    const cleared = setPropOrClear(doc, node.id, 'href', '')
    expect('href' in cleared.tree[0].p).toBe(false)
    expect(cleared.tree[0].p.variant).toBe('outline')
    expect(setPropOrClear(doc, node.id, 'href', 'https://a.b').tree[0].p.href).toBe('https://a.b')
    expect(setPropOrClear(doc, node.id, 'ph', '').tree[0].p.ph).toBe('')
  })
})
