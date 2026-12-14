import { mappedKeys } from '../adapters/ferriskey-tree'
import { CONTAINER_TYPES } from '../data/blocks'
import { FERRISKEY_DEFAULTS } from '../data/ferriskey-defaults'
import type { BlockNode, BlockProps, BlockType } from '../types'

type Seed = Partial<Omit<BlockNode, 'id' | 'type'>>

const field = (label: string, ph: string, name: string, type = 'text'): Seed => ({
  content: label,
  p: { ...(ph ? { ph } : {}), name, type },
})

export const HEADING_SIZES: Readonly<Record<number, number>> = { 1: 30, 2: 24, 3: 20, 4: 17 }

export const DEFAULT_HEADING_LEVEL = 2

export const headingSizeFor = (level: number): number =>
  HEADING_SIZES[level] ?? HEADING_SIZES[DEFAULT_HEADING_LEVEL]

const DEFAULTS: Record<BlockType, () => Seed> = {
  container: () => ({
    p: { dir: 'column', gap: 12, pad: 16, align: 'stretch', w: 100 },
    c: [],
  }),
  card: () => ({
    p: { maxw: 440, align: 'center' },
    c: [createNode('card-header'), createNode('card-content'), createNode('card-footer')],
  }),
  'card-header': () => ({ p: { ta: 'center', gap: 6 }, c: [] }),
  'card-content': () => ({ p: { gap: 12 }, c: [] }),
  'card-footer': () => ({ p: { gap: 8, ta: 'center' }, c: [] }),
  heading: () => ({
    content: 'Heading',
    p: {
      level: DEFAULT_HEADING_LEVEL,
      fs: headingSizeFor(DEFAULT_HEADING_LEVEL),
      ta: 'center',
      fw: 500,
    },
  }),
  text: () => ({
    content: 'Some supporting text.',
    p: { ta: 'center', fs: 14 },
  }),
  image: () => ({ p: { src: '/logo_ferriskey.png', alt: 'Logo', w: 48, align: 'center', r: 8 } }),
  spacer: () => ({ p: { h: 16 } }),
  divider: () => ({ p: { th: 1, w: 100 } }),
  button: () => ({ content: 'Button', p: { href: '/', variant: 'outline', full: 1 } }),
  username_input: () => field('Username', '', 'username'),
  first_name_input: () => field('First name', '', 'first_name'),
  last_name_input: () => field('Last name', '', 'last_name'),
  email_input: () => field('Email', 'name@example.com', 'email'),
  password_input: () => field('Password', '', 'password', 'password'),
  password_confirm_input: () => field('Confirm password', '', 'password_confirm', 'password'),
  totp_input: () => field('One-time code', '123456', 'totp'),
  user_code_input: () => field('Enter the code shown on your device', 'ABCD-EFGH', 'user_code'),
  input: () => field('Label', '', 'field'),
  submit_button: () => ({ content: 'Continue', p: { full: 1 } }),
  forgot_password_link: () => ({ content: 'Forgot your password?', p: {} }),
  register_link: () => ({ content: 'No account? Create one', p: {} }),
  back_to_login_link: () => ({ content: 'Back to sign in', p: {} }),
  passkey_button: () => ({ content: 'Continue with a passkey', p: { full: 1 } }),
  magic_link_button: () => ({ content: 'Email me a sign-in link', p: { full: 1 } }),
  identity_providers: () => ({ p: {} }),
  form_error_banner: () => ({ p: {} }),
  consent_scopes: () => ({ content: 'is requesting access to your account.', p: {} }),
  consent_allow_button: () => ({ content: 'Allow', p: { full: 1 } }),
  consent_deny_button: () => ({ content: 'Deny', p: { full: 1 } }),
  device_consent: () => ({ content: 'is asking to sign in as you.', p: {} }),
  device_approve_button: () => ({ content: 'Approve', p: { full: 1 } }),
  device_deny_button: () => ({ content: 'Deny', p: { full: 1 } }),
  account_list: () => ({ p: {} }),
  totp_qr_code: () => ({ p: {} }),
  totp_secret: () => ({ p: {} }),
}

function extrasOf(type: BlockType): BlockNode['x'] {
  const mapped = mappedKeys(type)
  const props = Object.fromEntries(
    Object.entries(FERRISKEY_DEFAULTS[type]).filter(([key]) => !mapped.has(key))
  )
  return Object.keys(props).length ? { props } : undefined
}

export function createNode(type: BlockType, overrides: Seed = {}): BlockNode {
  const merged: Seed & { p: BlockProps } = { p: {}, ...DEFAULTS[type](), ...overrides }
  const children = merged.c ?? (CONTAINER_TYPES.has(type) ? [] : undefined)
  const x = merged.x ?? extrasOf(type)
  return {
    ...merged,
    id: crypto.randomUUID(),
    type,
    ...(children ? { c: children } : {}),
    ...(x ? { x } : {}),
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function withFreshRawIds(raw: unknown): unknown {
  if (!isRecord(raw)) return raw
  return {
    ...raw,
    ...(typeof raw.id === 'string' ? { id: crypto.randomUUID() } : {}),
    ...(Array.isArray(raw.children) ? { children: raw.children.map(withFreshRawIds) } : {}),
  }
}

export function withFreshIds(node: BlockNode): BlockNode {
  return {
    ...node,
    id: crypto.randomUUID(),
    ...(node.c ? { c: node.c.map(withFreshIds) } : {}),
    ...(node.type === 'foreign' ? { raw: withFreshRawIds(node.raw) } : {}),
  }
}
