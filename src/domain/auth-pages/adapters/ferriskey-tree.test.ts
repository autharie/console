import { describe, expect, it } from 'vitest'

import { PRESETS } from '../data/presets'
import { createNode } from '../model/create-node'
import { seedTree } from '../model/seed'
import { PAGE_TYPE_IDS } from '../types'
import type { BlockNode } from '../types'
import { fromFerriskey, toFerriskey, type FerriskeyNode } from './ferriskey-tree'

const node = (over: Partial<BlockNode> & Pick<BlockNode, 'type'>): BlockNode => ({
  id: 'n',
  p: {},
  ...over,
})

const fk = (over: Partial<FerriskeyNode> & Pick<FerriskeyNode, 'type'>): FerriskeyNode => ({
  id: 'n',
  props: {},
  styles: {},
  children: [],
  ...over,
})

const one = (input: BlockNode): FerriskeyNode => toFerriskey([input])[0]

describe('round trip from the console', () => {
  it.each(PAGE_TYPE_IDS.map((t) => [t] as const))('seed of %s', (type) => {
    const tree = seedTree(type)
    expect(fromFerriskey(toFerriskey(tree))).toEqual(tree)
  })

  it.each(PRESETS.map((p) => [p.id, p] as const))('preset %s', (_id, preset) => {
    const tree = preset.build()
    expect(fromFerriskey(toFerriskey(tree))).toEqual(tree)
  })
})

describe('round trip from FerrisKey', () => {
  const tree: FerriskeyNode[] = [
    fk({
      id: 'div1',
      type: 'div',
      props: { display: 'flex', gap: '' },
      children: [fk({ id: 'brand1', type: 'brand_panel', props: { heading: 'Hi', items: ['a'] } })],
    }),
    fk({
      id: 'cont',
      type: 'container',
      name: 'Main',
      props: { direction: 'row', gap: 'var(--fk-gap, 12px)', padding: '8px', zIndex: '3' },
      breakpoints: { md: { direction: 'column' } },
      styles: { opacity: 0.5 },
      children: [
        fk({
          id: 'mail',
          type: 'email_input',
          props: {
            label: 'Mail',
            placeholder: 'a@b.c',
            helperText: 'We never share it',
            type: 'text',
            name: 'email',
          },
        }),
      ],
    }),
    fk({
      id: 'card',
      type: 'card',
      props: { maxWidth: '440px', align: 'center' },
      children: [
        fk({ id: 'head', type: 'card-header', props: { textAlign: 'center', gap: '6px' } }),
        fk({
          id: 'body',
          type: 'card-content',
          props: { gap: '12px' },
          children: [fk({ id: 'h', type: 'heading', props: { level: '2' }, content: 'Welcome' })],
        }),
        fk({
          id: 'foot',
          type: 'card-footer',
          props: { direction: 'row', justifyContent: 'flex-end', gap: '8px' },
        }),
      ],
    }),
    fk({
      id: 'odd',
      type: 'text',
      props: { fontSize: 'var(--fk-font-base-size, 16px)' },
      content: 'x',
    }),
    fk({ id: 'weird', type: 'spacer', props: { height: '1.0px' } }),
    fk({ id: 'extra', type: 'spacer', props: { height: '8px' }, ...{ locked: true } }),
  ]

  it('writes back what it read', () => {
    expect(toFerriskey(fromFerriskey(tree))).toEqual(tree)
  })

  it('turns unknown types into foreign nodes holding the original', () => {
    const read = fromFerriskey(tree)
    expect(read[0]).toEqual({ id: 'div1', type: 'foreign', p: {}, raw: tree[0] })
    expect(read[5].type).toBe('foreign')
  })

  it('keeps what the console cannot map in x', () => {
    const container = fromFerriskey(tree)[1]
    expect(container.p).toEqual({ dir: 'row', pad: 8 })
    expect(container.x).toEqual({
      name: 'Main',
      breakpoints: { md: { direction: 'column' } },
      styles: { opacity: 0.5 },
      props: { gap: 'var(--fk-gap, 12px)', zIndex: '3' },
    })
  })

  it('lets the mapped value win once the console key is set', () => {
    const container = fromFerriskey(tree)[1]
    const edited = { ...container, p: { ...container.p, gap: 4 } }
    expect(one(edited).props).toEqual({
      direction: 'row',
      gap: '4px',
      padding: '8px',
      zIndex: '3',
    })
  })
})

describe('mapping table', () => {
  it('container', () => {
    expect(
      one(
        node({
          type: 'container',
          p: { dir: 'row', gap: 12, pad: 0, align: 'center', w: 80, bg: '#fff', r: 4 },
          c: [],
        })
      )
    ).toEqual(
      fk({
        type: 'container',
        props: {
          direction: 'row',
          gap: '12px',
          padding: '0px',
          align: 'center',
          width: '80%',
          backgroundColor: '#fff',
          borderRadius: '4px',
        },
      })
    )
  })

  it('card', () => {
    expect(one(node({ type: 'card', p: { maxw: 440, align: 'left' }, c: [] }))).toEqual(
      fk({ type: 'card', props: { maxWidth: '440px', align: 'left' } })
    )
  })

  it('card-header and card-content', () => {
    expect(one(node({ type: 'card-header', p: { ta: 'right', gap: 6 }, c: [] })).props).toEqual({
      textAlign: 'right',
      gap: '6px',
    })
    expect(one(node({ type: 'card-content', p: { gap: 10 }, c: [] })).props).toEqual({
      gap: '10px',
    })
  })

  it.each([
    ['left', 'flex-start'],
    ['center', 'center'],
    ['right', 'flex-end'],
  ])('card-footer aligned %s', (ta, alignItems) => {
    expect(one(node({ type: 'card-footer', p: { gap: 8, ta }, c: [] })).props).toEqual({
      gap: '8px',
      direction: 'column',
      alignItems,
    })
  })

  it('heading', () => {
    expect(
      one(
        node({
          type: 'heading',
          content: 'Hi',
          p: { level: 3, fw: 500, color: '#111', ta: 'left' },
        })
      )
    ).toEqual(
      fk({
        type: 'heading',
        content: 'Hi',
        props: { level: '3', fontWeight: '500', color: '#111', textAlign: 'left' },
      })
    )
  })

  it('text', () => {
    expect(
      one(node({ type: 'text', content: 'T', p: { fs: 14, color: '#222', ta: 'center' } }))
    ).toEqual(
      fk({
        type: 'text',
        content: 'T',
        props: { fontSize: '14px', color: '#222', textAlign: 'center' },
      })
    )
  })

  it('image', () => {
    expect(
      one(
        node({
          type: 'image',
          p: { src: 'https://a.b/c.png', alt: 'Logo', w: 48, align: 'center', r: 8 },
        })
      )
    ).toEqual(
      fk({
        type: 'image',
        props: {
          src: 'https://a.b/c.png',
          alt: 'Logo',
          width: '48px',
          align: 'center',
          borderRadius: '8px',
        },
      })
    )
  })

  it('spacer and divider', () => {
    expect(one(node({ type: 'spacer', p: { h: 16 } })).props).toEqual({ height: '16px' })
    expect(one(node({ type: 'divider', p: { th: 2, w: 100 } })).props).toEqual({
      thickness: '2px',
      width: '100%',
    })
  })

  it('button', () => {
    expect(
      one(node({ type: 'button', content: 'Go', p: { href: '/x', variant: 'outline', full: 1 } }))
    ).toEqual(
      fk({
        type: 'button',
        content: 'Go',
        props: { href: '/x', variant: 'outline', fullWidth: 'true' },
      })
    )
    expect(one(node({ type: 'button', p: { full: 0 } })).props).toEqual({ fullWidth: 'false' })
  })

  it.each([
    'submit_button',
    'passkey_button',
    'magic_link_button',
    'consent_allow_button',
    'consent_deny_button',
    'device_approve_button',
    'device_deny_button',
  ] as const)('%s writes fullWidth and content', (type) => {
    expect(one(node({ type, content: 'Go', p: { full: 1 } }))).toEqual(
      fk({ type, content: 'Go', props: { fullWidth: 'true' } })
    )
    expect(one(node({ type, content: 'Go', p: {} })).props).toEqual({})
  })

  it.each([
    'username_input',
    'first_name_input',
    'last_name_input',
    'email_input',
    'password_input',
    'password_confirm_input',
    'totp_input',
    'user_code_input',
    'input',
  ] as const)('%s writes label, placeholder, helperText, name and type', (type) => {
    expect(
      one(
        node({
          type,
          content: 'Label',
          p: { ph: 'ph', helper: 'help', name: 'nm', type: 'password' },
        })
      )
    ).toEqual(
      fk({
        type,
        props: {
          label: 'Label',
          placeholder: 'ph',
          helperText: 'help',
          name: 'nm',
          type: 'password',
        },
      })
    )
  })

  it.each(['consent_scopes', 'device_consent'] as const)('%s writes label', (type) => {
    expect(one(node({ type, content: 'is asking' }))).toEqual(
      fk({ type, props: { label: 'is asking' } })
    )
  })

  it.each(['forgot_password_link', 'register_link', 'back_to_login_link'] as const)(
    '%s writes content',
    (type) => {
      expect(one(node({ type, content: 'Link' }))).toEqual(fk({ type, content: 'Link' }))
    }
  )

  it('writes children as an array and never an empty id', () => {
    const inner = node({ id: 'in', type: 'text', content: 'a' })
    const out = one(node({ id: 'out', type: 'container', c: [inner] }))
    expect(out.children).toHaveLength(1)
    expect(out.children[0].id).toBe('in')
  })

  it('does not write an empty string', () => {
    expect(one(node({ type: 'container', p: { bg: '' }, c: [] })).props).toEqual({})
  })
})

describe('new nodes carry FerrisKey defaults for unmapped keys', () => {
  it('submit_button', () => {
    expect(one(createNode('submit_button')).props).toMatchObject({
      variant: 'primary',
      submit: 'true',
      align: 'center',
      fullWidth: 'true',
    })
  })

  it('identity_providers', () => {
    expect(one(createNode('identity_providers')).props).toEqual({
      separatorLabel: 'Or continue with',
      buttonLabel: 'Continue with',
    })
  })

  it('does not copy defaults of mapped keys into x', () => {
    expect(createNode('container').x).toBeUndefined()
    expect(createNode('card-footer').x).toEqual({ props: { justifyContent: 'flex-end' } })
  })
})

describe('malformed input', () => {
  it('rejects a tree that is not an array', () => {
    expect(() => fromFerriskey({})).toThrow('tree')
    expect(() => fromFerriskey(null)).toThrow('tree')
  })

  it('names the field of a node without a type', () => {
    expect(() => fromFerriskey([{ id: 'a', props: {}, styles: {}, children: [] }])).toThrow(
      'tree[0].type'
    )
    expect(() =>
      fromFerriskey([fk({ type: 'container', children: [{ id: 'b' } as FerriskeyNode] })])
    ).toThrow('tree[0].children[0].type')
  })

  it('rejects a node that is not an object', () => {
    expect(() => fromFerriskey([3])).toThrow('tree[0]')
  })

  it('keeps a known type with a broken shape as foreign', () => {
    const odd = { id: 'a', type: 'text', props: 'no' }
    expect(fromFerriskey([odd])[0]).toEqual({ id: 'a', type: 'foreign', p: {}, raw: odd })
    expect(toFerriskey(fromFerriskey([odd]))).toEqual([odd])
  })
})
