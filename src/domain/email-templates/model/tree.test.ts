import { describe, expect, it } from 'vitest'

import { fromFerriskey, toFerriskey } from '../adapters/ferriskey-structure'
import type { MailDoc, MailNode } from '../types'
import { createNode } from './factory'
import { presetDoc } from './presets'
import {
  acceptsChildren,
  addNode,
  dropNode,
  duplicateNode,
  findNode,
  isFailure,
  levelTypeOf,
  setProp,
  toggleNetwork,
  type EditResult,
} from './tree'

const edited = (result: EditResult): MailDoc => {
  if (!result || isFailure(result)) throw new Error('edit refused')
  return result.doc
}

const foreignDoc = (): MailDoc =>
  fromFerriskey({
    children: [
      {
        id: 'hero',
        type: 'mj-hero',
        props: {},
        styles: {},
        children: [{ id: 'inner', type: 'mj-text', props: {}, styles: {}, children: [] }],
      },
      {
        id: 's',
        type: 'mj-section',
        props: {},
        styles: {},
        children: [
          {
            id: 'c',
            type: 'mj-column',
            props: {},
            styles: {},
            children: [
              { id: 'raw', type: 'mj-raw', props: {}, styles: {}, children: [], content: 'x' },
            ],
          },
        ],
      },
    ],
  })

describe('setting a property', () => {
  it('drops a property that is emptied, so the round trip stays exact', () => {
    const doc = presetDoc('reset_password')
    const section = doc.root[1] as MailNode
    const column = section.c?.[0] as MailNode
    const button = column.c?.find((node) => node.type === 'button') as MailNode
    const next = edited(setProp(doc, button.id, 'href', ''))
    expect(findNode(next.root, button.id)?.node.p).not.toHaveProperty('href')
    const full = edited(setProp(next, button.id, 'full', 1))
    expect(findNode(full.root, button.id)?.node.p.full).toBe(1)
    const auto = edited(setProp(full, button.id, 'full', 0))
    expect(findNode(auto.root, button.id)?.node.p).not.toHaveProperty('full')
    expect(fromFerriskey(toFerriskey(auto))).toEqual(auto)
  })

  it('refuses to edit a locked block', () => {
    expect(setProp(foreignDoc(), 'hero', 'bg', '#FFFFFF')).toBeNull()
  })
})

describe('the networks', () => {
  it('forgets the link of a network that is switched off', () => {
    const doc: MailDoc = fromFerriskey({
      children: [
        {
          id: 's',
          type: 'mj-section',
          props: {},
          styles: {},
          children: [
            {
              id: 'c',
              type: 'mj-column',
              props: {},
              styles: {},
              children: [
                {
                  id: 'so',
                  type: 'mj-social',
                  props: {},
                  styles: {},
                  children: [
                    {
                      id: 'e1',
                      type: 'mj-social-element',
                      props: { name: 'x', href: 'https://x.com/a' },
                      styles: {},
                      children: [],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    })
    const off = edited(toggleNetwork(doc, 'so', 'x'))
    expect(findNode(off.root, 'so')?.node.x?.elements).toBeUndefined()
    expect(fromFerriskey(toFerriskey(off))).toEqual(off)
  })
})

describe('locked blocks', () => {
  it('sit at the level of their parent', () => {
    const doc = foreignDoc()
    expect(levelTypeOf(doc, 'hero')).toBe('section')
    expect(levelTypeOf(doc, 'raw')).toBe('text')
  })

  it('get new ids, inside their source too, when duplicated', () => {
    const doc = foreignDoc()
    const next = edited(duplicateNode(doc, 'hero'))
    const copy = next.root[1] as MailNode
    expect(copy.type).toBe('foreign')
    expect(copy.id).not.toBe('hero')
    expect(copy.raw?.id).toBe(copy.id)
    const children: Array<{ id: string }> = Array.isArray(copy.raw?.children)
      ? copy.raw.children
      : []
    const inner = children[0]
    expect(inner?.id).not.toBe('inner')
    expect(doc.root[0]?.raw?.id).toBe('hero')
  })

  it('give new ids to the links of a duplicated social block', () => {
    const social = createNode('social')
    social.x = { ...social.x, elements: { web: { id: 'old', href: 'https://a.b' } } }
    const section = createNode('section')
    const column = section.c?.[0]
    if (column) column.c = [social]
    const next = edited(duplicateNode({ root: [section] }, social.id))
    const copy = next.root[0]?.c?.[0]?.c?.[1]
    expect(copy?.x?.elements?.web).toEqual({ href: 'https://a.b' })
  })
})

describe('adding a block', () => {
  it('starts an image without a source', () => {
    const doc = presetDoc('magic_link')
    const next = edited(addNode(doc, null, 'image'))
    const added = next.root.at(-1)?.c?.at(-1)?.c?.at(-1)
    expect(added?.type).toBe('image')
    expect(added?.p).not.toHaveProperty('src')
    expect(JSON.stringify(next)).not.toContain('data:')
  })
})

describe('moving a block', () => {
  const wrapperDoc = (): MailDoc => {
    const base = presetDoc('magic_link')
    const wrapper = fromFerriskey({
      children: [{ id: 'wrap', type: 'mj-wrapper', props: {}, styles: {}, children: [] }],
    }).root
    return { root: [...wrapper, ...base.root] }
  }

  const anyColumn = (doc: MailDoc): MailNode => {
    const column = doc.root.find((node) => node.type === 'section')?.c?.[0]
    if (!column) throw new Error('no column')
    return column
  }

  it('leaves the tree unchanged when the parent is a locked block', () => {
    const doc = wrapperDoc()
    const before = structuredClone(doc)
    const column = anyColumn(doc)
    const block = column.c?.[0]
    if (!block) throw new Error('no block')
    const target = {
      parentId: 'wrap',
      index: 0,
      wrap: false,
      indicator: { x: 0, y: 0, w: 0, h: 0 },
    }
    expect(dropNode(doc, { mode: 'move', id: block.id }, target)).toBeNull()
    expect(dropNode(doc, { mode: 'move', id: column.id }, target)).toBeNull()
    expect(doc).toEqual(before)
  })

  it('leaves the tree unchanged when a block is dropped inside itself', () => {
    const doc = wrapperDoc()
    const section = doc.root.find((node) => node.type === 'section')
    const column = anyColumn(doc)
    if (!section) throw new Error('no section')
    const target = {
      parentId: column.id,
      index: 0,
      wrap: false,
      indicator: { x: 0, y: 0, w: 0, h: 0 },
    }
    expect(dropNode(doc, { mode: 'move', id: section.id }, target)).toBeNull()
  })

  it('still moves a block into a column', () => {
    const doc = wrapperDoc()
    const column = anyColumn(doc)
    const target = {
      parentId: column.id,
      index: 0,
      wrap: false,
      indicator: { x: 0, y: 0, w: 0, h: 0 },
    }
    const moved = edited(dropNode(doc, { mode: 'new', kind: 'spacer', label: 'Spacer' }, target))
    expect(findNode(moved.root, column.id)?.node.c?.[0]?.type).toBe('spacer')
  })

  it('knows which nodes take children', () => {
    const doc = wrapperDoc()
    expect(acceptsChildren(doc, 'wrap')).toBe(false)
    expect(acceptsChildren(doc, anyColumn(doc).id)).toBe(true)
  })
})
