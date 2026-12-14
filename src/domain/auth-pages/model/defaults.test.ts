import { describe, expect, it } from 'vitest'

import { toFerriskey } from '../adapters/ferriskey-tree'
import { PRESETS } from '../data/presets'
import { BLOCK_TYPES, PAGE_TYPE_IDS } from '../types'
import type { BlockNode } from '../types'
import { createNode, withFreshIds } from './create-node'
import { setContent, setProp, setPropOrClear } from './doc-ops'
import { checkDocument } from './guard'
import { seedDoc } from './seed'

describe('defaults pass the guard', () => {
  it.each(PRESETS.map((p) => [p.id, p] as const))('preset %s', (_id, preset) => {
    expect(checkDocument({ tree: preset.build() })).toBeNull()
  })

  it.each(BLOCK_TYPES.map((t) => [t] as const))('new %s block', (type) => {
    expect(checkDocument({ tree: [createNode(type)] })).toBeNull()
  })

  it.each(PAGE_TYPE_IDS.map((t) => [t] as const))('seed of %s', (type) => {
    expect(checkDocument(seedDoc(type))).toBeNull()
  })
})

describe('setPropOrClear', () => {
  it('removes an emptied prop and keeps the others', () => {
    const node = createNode('button')
    const doc = { tree: [node] }
    const cleared = setPropOrClear(doc, node.id, 'href', '')
    expect('href' in cleared.tree[0].p).toBe(false)
    expect(cleared.tree[0].p.variant).toBe('outline')
    expect(setPropOrClear(doc, node.id, 'href', 'https://a.b').tree[0].p.href).toBe('https://a.b')
    const field = createNode('email_input')
    const emptied = setPropOrClear({ tree: [field] }, field.id, 'ph', '')
    expect('ph' in emptied.tree[0].p).toBe(false)
  })

  it('drops the FerrisKey value it replaces from x.props', () => {
    const node: BlockNode = {
      id: 'a',
      type: 'container',
      p: {},
      c: [],
      x: { name: 'Main', props: { gap: 'var(--fk-gap, 12px)', zIndex: '3' } },
    }
    const set = setProp({ tree: [node] }, 'a', 'gap', 8).tree[0]
    expect(set.p.gap).toBe(8)
    expect(set.x).toEqual({ name: 'Main', props: { zIndex: '3' } })
    const only: BlockNode = { ...node, x: { props: { gap: 'var(--fk-gap, 12px)' } } }
    expect(setProp({ tree: [only] }, 'a', 'gap', 8).tree[0].x).toBeUndefined()
  })

  it('drops the label it replaces when the text changes', () => {
    const node: BlockNode = {
      id: 'a',
      type: 'email_input',
      p: {},
      x: { props: { label: 5 } },
    }
    expect(setContent({ tree: [node] }, 'a', 'Mail').tree[0].x).toBeUndefined()
  })

  it('drops the footer direction and alignment when the alignment is set', () => {
    const footer: BlockNode = {
      id: 'a',
      type: 'card-footer',
      p: {},
      c: [],
      x: { props: { direction: 'row', alignItems: 'baseline', justifyContent: 'flex-end' } },
    }
    expect(setProp({ tree: [footer] }, 'a', 'ta', 'left').tree[0].x).toEqual({
      props: { justifyContent: 'flex-end' },
    })
  })
})

describe('new blocks', () => {
  it('never hold an empty string, which FerrisKey could not keep', () => {
    for (const type of BLOCK_TYPES) {
      expect(Object.values(createNode(type).p)).not.toContain('')
    }
  })
})

describe('withFreshIds', () => {
  it('renews every id of a foreign subtree', () => {
    const raw = {
      id: 'a',
      type: 'div',
      props: {},
      styles: {},
      children: [{ id: 'b', type: 'text', props: {}, styles: {}, children: [] }],
    }
    const copy = withFreshIds({ id: 'a', type: 'foreign', p: {}, raw })
    const [written] = toFerriskey([copy])[0].children
    expect(written.id).toBe(copy.id)
    expect(written.id).not.toBe('a')
    expect(written.children[0].id).not.toBe('b')
    expect(checkDocument({ tree: [{ id: 'a', type: 'foreign', p: {}, raw }, copy] })).toBeNull()
    expect(new Set([raw.id, raw.children[0].id, written.id, written.children[0].id]).size).toBe(4)
  })

  it('gives the alternative buttons the full width FerrisKey gives them', () => {
    const [written] = toFerriskey([createNode('consent_allow_button')])[0].children
    expect(written.props.fullWidth).toBe('true')
  })
})
