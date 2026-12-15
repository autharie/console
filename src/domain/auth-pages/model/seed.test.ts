import { describe, expect, it } from 'vitest'

import { toFerriskey, type FerriskeyNode } from '../adapters/ferriskey-tree'
import { REQUIRED_BLOCKS } from '../data/page-types'
import { PAGE_TYPE_IDS, type PageTypeId } from '../types'
import { checkTree, isPlainCss, STYLE_PROPS } from './guard'
import { seedTree } from './seed'
import { missingBlocks } from './tree'

const FERRISKEY_REQUIRED: Record<PageTypeId, ReadonlyArray<string>> = {
  login: ['email_input', 'password_input', 'submit_button', 'identity_providers'],
  register: ['email_input', 'password_input', 'submit_button'],
  totp: ['totp_input', 'submit_button'],
  forgot_password: ['email_input', 'submit_button'],
  reset_password: ['password_input', 'submit_button'],
  magic_link_verify: ['submit_button'],
  magic_link_request: ['email_input', 'submit_button'],
  verify_email: ['submit_button'],
  email_verified: [],
  totp_setup: ['totp_qr_code', 'totp_input', 'submit_button'],
  device_verify: ['user_code_input', 'device_approve_button', 'device_deny_button'],
  device_verified: [],
  consent: ['consent_scopes', 'consent_allow_button', 'consent_deny_button'],
  account_chooser: ['account_list'],
}

const CHILD_RENDERING = [
  'container',
  'flex',
  'grid',
  'div',
  'card',
  'card-header',
  'card-content',
  'card-footer',
]

function collect(value: unknown, acc: Set<string>): void {
  if (Array.isArray(value)) {
    for (const item of value) collect(item, acc)
    return
  }
  if (typeof value !== 'object' || value === null) return
  const { type, children } = value as { type?: unknown; children?: unknown }
  const renders = typeof type !== 'string' || CHILD_RENDERING.includes(type)
  if (typeof type === 'string') acc.add(type)
  if (renders) collect(children, acc)
}

function styleValues(nodes: ReadonlyArray<FerriskeyNode>): unknown[] {
  return nodes.flatMap((n) => [
    ...STYLE_PROPS.filter((name) => name in n.props).map((name) => n.props[name]),
    ...styleValues(n.children),
  ])
}

describe('seeds against FerrisKey', () => {
  it('uses the same required blocks as validation.rs', () => {
    expect(REQUIRED_BLOCKS).toEqual(FERRISKEY_REQUIRED)
  })

  it.each(PAGE_TYPE_IDS.map((t) => [t] as const))('seed of %s', (type) => {
    const tree = toFerriskey(seedTree(type))
    const types = new Set<string>()
    collect(tree, types)
    expect(FERRISKEY_REQUIRED[type].filter((block) => !types.has(block))).toEqual([])
    expect(missingBlocks(type, seedTree(type))).toEqual([])
    expect(styleValues(tree).every(isPlainCss)).toBe(true)
    expect(checkTree(tree)).toBeNull()
  })
})

describe('the default login model', () => {
  it('is one card that holds the identity providers in its content', () => {
    const tree = seedTree('login')
    expect(tree.map((node) => node.type)).toEqual(['card'])
    const content = tree[0].c?.find((part) => part.type === 'card-content')
    expect(content?.c?.at(-1)?.type).toBe('identity_providers')
  })
})
