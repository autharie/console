import { describe, expect, it } from 'vitest'

import { EMAIL_TYPES } from './template'
import { presetDoc } from '../model/presets'
import { findNode, isFailure, setProp } from '../model/tree'
import type { FerriskeyNode, MailDoc, MailNode, StructureNode } from '../types'
import { fromFerriskey, toFerriskey } from './ferriskey-structure'

const node = (
  id: string,
  type: string,
  props: Record<string, unknown> = {},
  children: StructureNode[] = [],
  extra: Partial<FerriskeyNode> = {}
): FerriskeyNode => ({
  id,
  type,
  props,
  styles: {},
  children: children as FerriskeyNode[],
  ...extra,
})

const only = (doc: MailDoc): MailNode => {
  const first = doc.root[0]
  if (!first) throw new Error('empty document')
  return first
}

const inColumn = (child: FerriskeyNode) =>
  ({
    children: [node('s', 'mj-section', {}, [node('c', 'mj-column', {}, [child])])],
  }) as const

const blockOf = (doc: MailDoc): MailNode => {
  const block = only(doc).c?.[0]?.c?.[0]
  if (!block) throw new Error('no block')
  return block
}

describe('the round trip', () => {
  it.each(EMAIL_TYPES)('keeps the %s preset unchanged', (type) => {
    const doc = presetDoc(type)
    expect(fromFerriskey(toFerriskey(doc))).toEqual(doc)
  })

  it('keeps a structure FerrisKey sent, whatever it holds', () => {
    const structure = {
      children: [
        node('hero', 'mj-hero', { mode: 'fluid-height', 'background-url': 'https://a.b/c.png' }, [
          node('hero-text', 'mj-text', {}, [], { content: 'Hello' }),
        ]),
        node('wrap', 'mj-wrapper', { 'full-width': 'full-width' }, [
          node('wrap-sec', 'mj-section', {}, [
            node('wrap-col', 'mj-column', {}, [
              node('wrap-t', 'mj-text', {}, [], { content: 'x' }),
            ]),
          ]),
        ]),
        node('raw', 'mj-raw', {}, [], { content: '<!-- a -->' }),
        node(
          'sec',
          'mj-section',
          { padding: '10px 20px 30px 40px', 'background-color': '#ffffff' },
          [
            node('col', 'mj-column', { 'vertical-align': 'middle' }, [
              node(
                'txt',
                'mj-text',
                { 'font-size': '15px', 'css-class': 'intro', color: '#112233' },
                [],
                {
                  content: '<p>Hi {{user.first_name}}</p>',
                  styles: { 'letter-spacing': '1px' },
                  name: 'Intro',
                  breakpoints: { sm: { 'font-size': '12px' } },
                }
              ),
              node(
                'soc',
                'mj-social',
                { align: 'center', 'icon-size': '30px', mode: 'horizontal' },
                [
                  node('soc-1', 'mj-social-element', {
                    name: 'github',
                    href: 'https://github.com/a',
                  }),
                  node('soc-2', 'mj-social-element', { name: 'x', href: 'https://x.com/a' }),
                ]
              ),
              node('btn', 'mj-button', { width: '50%', padding: '8px', 'font-size': '1.2em' }, [], {
                content: 'Go',
              }),
            ]),
          ]
        ),
      ],
    }
    expect(toFerriskey(fromFerriskey(structure))).toEqual(structure)
  })

  it('keeps the original spelling of a value it can read', () => {
    const structure = inColumn(
      node('t', 'mj-text', { padding: '8px', 'line-height': '1.60', 'font-size': '15.0px' }, [], {
        content: 'a',
      })
    )
    const doc = fromFerriskey(structure)
    expect(blockOf(doc).p).toMatchObject({ py: 8, px: 8, lh: 1.6, fs: 15 })
    expect(toFerriskey(doc)).toEqual(structure)
  })

  it('writes the new value once a mapped property changes', () => {
    const doc = fromFerriskey(
      inColumn(node('t', 'mj-text', { padding: '8px' }, [], { content: 'a' }))
    )
    const changed: MailDoc = structuredClone(doc)
    const block = blockOf(changed)
    block.p.py = 12
    const out = toFerriskey(changed).children[0] as FerriskeyNode
    const written = out.children[0]?.children[0]?.props.padding
    expect(written).toBe('12px 8px')
  })

  it('keeps nodes it does not rebuild as foreign nodes', () => {
    const hero = node('hero', 'mj-hero', {}, [node('h', 'mj-text', {}, [], { content: 'x' })])
    const doc = fromFerriskey({ children: [hero] })
    expect(only(doc)).toMatchObject({ id: 'hero', type: 'foreign', raw: hero })
    const odd = node('c', 'mj-column', {}, [
      node('i', 'mj-table', { width: '100%' }, [], { content: '<tr/>' }),
    ])
    const inner = fromFerriskey({ children: [node('s', 'mj-section', {}, [odd])] })
    expect(only(inner).c?.[0]?.c?.[0]?.type).toBe('foreign')
  })

  it('makes a foreign node of a node that is not at its level', () => {
    const doc = fromFerriskey({ children: [node('t', 'mj-text', {}, [], { content: 'x' })] })
    expect(only(doc).type).toBe('foreign')
  })

  it('makes a foreign node of a social block it cannot rebuild', () => {
    const social = node('s', 'mj-social', {}, [
      node('e', 'mj-social-element', { name: 'facebook', href: 'https://f.b' }),
    ])
    expect(blockOf(fromFerriskey(inColumn(social))).type).toBe('foreign')
    const withContent = node('s', 'mj-social', {}, [
      node('e', 'mj-social-element', { name: 'x', href: 'https://x.com' }, [], { content: 'X' }),
    ])
    expect(blockOf(fromFerriskey(inColumn(withContent))).type).toBe('foreign')
  })

  it('keeps ids as they are', () => {
    const doc = fromFerriskey(inColumn(node('Any_id-1', 'mj-spacer', { height: '20px' })))
    expect(only(doc).id).toBe('s')
    expect(blockOf(doc).id).toBe('Any_id-1')
  })
})

describe('the mapping', () => {
  const sectionOf = (doc: MailDoc) => toFerriskey(doc).children[0] as FerriskeyNode
  const column = (c: MailNode[], p: MailNode['p'] = {}): MailNode => ({
    id: 'c',
    type: 'column',
    p,
    c,
  })
  const wrap = (
    block: MailNode,
    sectionP: MailNode['p'] = {},
    columnP: MailNode['p'] = {}
  ): MailDoc => ({
    root: [{ id: 's', type: 'section', p: sectionP, c: [column([block], columnP)] }],
  })
  const blockOut = (doc: MailDoc) => sectionOf(doc).children[0]?.children[0] as FerriskeyNode

  it('writes a section', () => {
    const out = sectionOf(
      wrap({ id: 't', type: 'spacer', p: {} }, { bg: '#FFFFFF', py: 24, px: 16, r: 4 })
    )
    expect(out).toMatchObject({
      id: 's',
      type: 'mj-section',
      props: { 'background-color': '#FFFFFF', padding: '24px 16px', 'border-radius': '4px' },
      styles: {},
    })
  })

  it('writes a column', () => {
    const out = sectionOf(
      wrap({ id: 't', type: 'spacer', p: {} }, {}, { bg: '#F4F2F5', va: 'middle', py: 2, px: 3 })
    )
    expect(out.children[0]).toMatchObject({
      type: 'mj-column',
      props: { 'background-color': '#F4F2F5', 'vertical-align': 'middle', padding: '2px 3px' },
    })
  })

  it('writes a text', () => {
    const out = blockOut(
      wrap({
        id: 't',
        type: 'text',
        html: '<p>Hi</p>',
        p: { fs: 15, color: '#221F27', align: 'center', lh: 1.6, fw: 500, py: 6, px: 1 },
      })
    )
    expect(out).toMatchObject({
      type: 'mj-text',
      content: '<p>Hi</p>',
      props: {
        'font-size': '15px',
        color: '#221F27',
        align: 'center',
        'line-height': '1.6',
        'font-weight': '500',
        padding: '6px 1px',
      },
    })
  })

  it('writes an image', () => {
    const out = blockOut(
      wrap({
        id: 'i',
        type: 'image',
        p: {
          src: 'https://a.b/c.png',
          alt: 'Logo',
          w: 56,
          align: 'right',
          href: 'https://a.b',
          r: 3,
          py: 8,
          px: 0,
        },
      })
    )
    expect(out).toMatchObject({
      type: 'mj-image',
      props: {
        src: 'https://a.b/c.png',
        alt: 'Logo',
        width: '56px',
        align: 'right',
        href: 'https://a.b',
        'border-radius': '3px',
        padding: '8px 0px',
      },
    })
  })

  it('writes a button', () => {
    const out = blockOut(
      wrap({
        id: 'b',
        type: 'button',
        p: {
          label: 'Go',
          href: '{{reset_link}}',
          bg: '#5B3CE6',
          color: '#FFFFFF',
          r: 6,
          fs: 15,
          align: 'left',
          full: 1,
          ipy: 12,
          ipx: 24,
          py: 6,
        },
      })
    )
    expect(out).toMatchObject({
      type: 'mj-button',
      content: 'Go',
      props: {
        href: '{{reset_link}}',
        'background-color': '#5B3CE6',
        color: '#FFFFFF',
        'border-radius': '6px',
        'font-size': '15px',
        align: 'left',
        width: '100%',
        'inner-padding': '12px 24px',
        padding: '6px 0px',
      },
    })
  })

  it('does not write a width for an automatic button', () => {
    const out = blockOut(wrap({ id: 'b', type: 'button', p: { label: 'Go', full: 0 } }))
    expect(out.props).not.toHaveProperty('width')
  })

  it('writes a divider', () => {
    const out = blockOut(
      wrap({
        id: 'd',
        type: 'divider',
        p: { color: '#E2DFE6', w: 80, th: 2, style: 'dashed', py: 12 },
      })
    )
    expect(out).toMatchObject({
      type: 'mj-divider',
      props: {
        'border-color': '#E2DFE6',
        width: '80%',
        'border-width': '2px',
        'border-style': 'dashed',
        padding: '12px 0px',
      },
    })
  })

  it('writes a spacer', () => {
    const out = blockOut(wrap({ id: 'p', type: 'spacer', p: { h: 24 } }))
    expect(out).toMatchObject({ type: 'mj-spacer', props: { height: '24px' } })
  })

  it('writes a social block with one element per network', () => {
    const out = blockOut(
      wrap({
        id: 'so',
        type: 'social',
        p: { align: 'center', size: 30, color: '#5B3CE6', py: 8 },
        nets: ['web', 'github'],
      })
    )
    expect(out).toMatchObject({
      type: 'mj-social',
      props: { align: 'center', 'icon-size': '30px', color: '#5B3CE6', padding: '8px 0px' },
    })
    expect(out.children.map((child) => child.type)).toEqual([
      'mj-social-element',
      'mj-social-element',
    ])
    expect(out.children.map((child) => child.props.name)).toEqual(['web', 'github'])
    for (const child of out.children) {
      expect(typeof child.props.href).toBe('string')
      expect(child.id).toMatch(/^[A-Za-z0-9_-]{1,64}$/)
    }
  })

  it('reads the padding of one or two pixel values', () => {
    const read = (padding: string) =>
      blockOf(fromFerriskey(inColumn(node('t', 'mj-text', { padding }, [], { content: '' })))).p
    expect(read('8px')).toMatchObject({ py: 8, px: 8 })
    expect(read('8px 0px')).toMatchObject({ py: 8, px: 0 })
    expect(read('8px 0')).toMatchObject({ py: 8, px: 0 })
    expect(read('1px 2px 3px')).not.toHaveProperty('py')
    expect(read('var(--fk-gap)')).not.toHaveProperty('py')
  })

  it('keeps the unreadable padding in the extras', () => {
    const doc = fromFerriskey({
      children: [
        node('s', 'mj-section', { padding: '10px 20px 30px 40px' }, [node('c', 'mj-column')]),
      ],
    })
    expect(only(doc).x?.props).toEqual({ padding: '10px 20px 30px 40px' })
    expect(only(doc).p).not.toHaveProperty('py')
  })
})

describe('the presets', () => {
  const NAMED = /^mj-/
  const types = (nodes: StructureNode[]): string[] =>
    nodes.flatMap((n) => [
      n.type,
      ...types(Array.isArray(n.children) ? (n.children as StructureNode[]) : []),
    ])

  it.each(EMAIL_TYPES)('turns the %s preset into a structure FerrisKey accepts', (type) => {
    const { children } = toFerriskey(presetDoc(type))
    expect(children.length).toBeGreaterThan(0)
    for (const kind of types(children)) expect(kind).toMatch(NAMED)
    for (const section of children) {
      expect(section.type).toBe('mj-section')
      for (const col of section.children as FerriskeyNode[]) {
        expect(col.type).toBe('mj-column')
        for (const block of col.children) expect(block.type).not.toBe('mj-section')
      }
    }
  })

  it.each(EMAIL_TYPES)('puts no data URI and no image without a link in %s', (type) => {
    expect(JSON.stringify(toFerriskey(presetDoc(type)))).not.toContain('data:')
  })
})

describe('the errors', () => {
  it('names the field that is wrong', () => {
    expect(() => fromFerriskey(null)).toThrow(/structure/)
    expect(() => fromFerriskey('x')).toThrow(/structure/)
    expect(() => fromFerriskey({})).toThrow(/children/)
    expect(() => fromFerriskey({ children: {} })).toThrow(/children/)
    expect(() => fromFerriskey({ children: [{ id: 'a' }] })).toThrow(/children\[0\]\.type/)
    expect(() => fromFerriskey({ children: [null] })).toThrow(/children\[0\]/)
    expect(() =>
      fromFerriskey({
        children: [
          node('s', 'mj-section', {}, [{ id: 'c', props: {}, styles: {}, children: [] } as never]),
        ],
      })
    ).toThrow(/children\[0\]\.children\[0\]\.type/)
  })
})

const edit = (
  doc: MailDoc,
  id: string,
  key: Parameters<typeof setProp>[2],
  value: string | number
) => {
  const result = setProp(doc, id, key, value)
  if (!result || isFailure(result)) throw new Error('edit refused')
  return result.doc
}

const blockNode = (structure: { children: StructureNode[] }): FerriskeyNode | undefined =>
  (structure.children[0] as FerriskeyNode).children[0]?.children[0]

const propsOf = (structure: { children: StructureNode[] }) => blockNode(structure)?.props ?? {}

describe('the root', () => {
  it('keeps the keys other than the children', () => {
    const structure = {
      type: 'mjml',
      head: { type: 'mj-head', children: [] },
      children: [node('s', 'mj-section')],
    }
    expect(toFerriskey(fromFerriskey(structure))).toEqual(structure)
  })

  it('keeps an id, props and styles on the root', () => {
    const structure = {
      id: 'root',
      props: { a: 'b' },
      styles: { c: 'd' },
      children: [node('s', 'mj-section')],
    }
    expect(toFerriskey(fromFerriskey(structure))).toEqual(structure)
  })

  it('gives a bare root no extra keys', () => {
    expect(fromFerriskey({ children: [] }).x).toBeUndefined()
  })
})

describe('an attribute the console reads but writes differently', () => {
  it.each(['10px', '10px 10px'])('keeps padding %j untouched, and drops it once cleared', (raw) => {
    const structure = inColumn(node('t', 'mj-text', { padding: raw }, [], { content: 'x' }))
    const doc = fromFerriskey(structure)
    expect(toFerriskey(doc)).toEqual(structure)
    const cleared = edit(edit(doc, 't', 'py', ''), 't', 'px', '')
    const out = propsOf(toFerriskey(cleared))
    expect(out).not.toHaveProperty('padding')
  })

  it('drops a font size written 14.0px once the value is cleared', () => {
    const structure = inColumn(
      node('t', 'mj-text', { 'font-size': '14.0px' }, [], { content: 'x' })
    )
    const doc = fromFerriskey(structure)
    expect(blockOf(doc).p.fs).toBe(14)
    expect(toFerriskey(doc)).toEqual(structure)
    expect(propsOf(toFerriskey(edit(doc, 't', 'fs', '')))).not.toHaveProperty('font-size')
  })

  it('keeps writing a changed value over the raw one', () => {
    const structure = inColumn(
      node('t', 'mj-text', { 'font-size': '14.0px' }, [], { content: 'x' })
    )
    const out = propsOf(toFerriskey(edit(fromFerriskey(structure), 't', 'fs', 16)))
    expect(out['font-size']).toBe('16px')
  })

  it('keeps a raw value the console cannot read', () => {
    const structure = inColumn(node('t', 'mj-text', { 'font-size': '1em' }, [], { content: 'x' }))
    const doc = fromFerriskey(structure)
    expect(toFerriskey(doc)).toEqual(structure)
  })
})

describe('the button label', () => {
  const button = (content: string) =>
    inColumn(node('b', 'mj-button', { href: 'https://a.b' }, [], { content }))

  it('escapes the typed text on write', () => {
    const doc = fromFerriskey(button('Go'))
    const out = toFerriskey(edit(doc, 'b', 'label', 'Tom & Jerry <3'))
    const written = blockNode(out)?.content
    expect(written).toBe('Tom &amp; Jerry &lt;3')
  })

  it('unescapes the stored text on read', () => {
    const doc = fromFerriskey(button('Tom &amp; Jerry'))
    expect(blockOf(doc).p.label).toBe('Tom & Jerry')
    expect(toFerriskey(doc)).toEqual(button('Tom &amp; Jerry'))
  })

  it('shows the text of a label with tags and writes it back untouched', () => {
    const structure = button('<b>Go</b> now')
    const doc = fromFerriskey(structure)
    expect(blockOf(doc).p.label).toBe('Go now')
    expect(toFerriskey(doc)).toEqual(structure)
  })

  it('writes the edited text of a label that had tags', () => {
    const doc = edit(fromFerriskey(button('<b>Go</b>')), 'b', 'label', 'Stop')
    const out = toFerriskey(doc)
    expect(blockNode(out)?.content).toBe('Stop')
    expect(findNode(doc.root, 'b')?.node.p.label).toBe('Stop')
  })

  it('keeps an entity the console would write differently', () => {
    const structure = button('Don&#39;t')
    const doc = fromFerriskey(structure)
    expect(blockOf(doc).p.label).toBe("Don't")
    expect(toFerriskey(doc)).toEqual(structure)
  })
})
