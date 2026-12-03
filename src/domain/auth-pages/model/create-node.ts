import { CONTAINER_TYPES } from '../data/blocks'
import type { BlockNode, BlockProps, BlockType } from '../types'

type Seed = Partial<Omit<BlockNode, 'id' | 'type'>>

const field = (label: string, ph: string, name: string, type = 'text'): Seed => ({
  content: label,
  p: { ph, helper: '', name, type },
})

const DEFAULTS: Record<BlockType, () => Seed> = {
  container: () => ({
    p: { dir: 'column', gap: 12, pad: 16, align: 'stretch', w: 100, maxw: 0, bg: '', r: 0 },
    c: [],
  }),
  card: () => ({
    p: { maxw: 440, align: 'center' },
    c: [createNode('card-header'), createNode('card-content'), createNode('card-footer')],
  }),
  'card-header': () => ({ p: { ta: 'center', gap: 6 }, c: [] }),
  'card-content': () => ({ p: { gap: 12 }, c: [] }),
  'card-footer': () => ({ p: { gap: 8, ta: 'center' }, c: [] }),
  heading: () => ({ content: 'Heading', p: { level: 2, ta: 'center', fw: 500, color: '' } }),
  text: () => ({
    content: 'Some supporting text.',
    p: { ta: 'center', fs: 14, color: '' },
  }),
  image: () => ({ p: { src: '', alt: 'Logo', w: 48, align: 'center', r: 8 } }),
  spacer: () => ({ p: { h: 16 } }),
  divider: () => ({ p: { th: 1, w: 100 } }),
  button: () => ({ content: 'Button', p: { href: '#', variant: 'outline', full: 1 } }),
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
  passkey_button: () => ({ content: 'Continue with a passkey', p: {} }),
  magic_link_button: () => ({ content: 'Email me a sign-in link', p: {} }),
  identity_providers: () => ({ p: { list: ['Google', 'GitHub'] } }),
  form_error_banner: () => ({ p: {} }),
  consent_scopes: () => ({
    content: 'is requesting access to your account.',
    p: { app: 'Patient portal' },
  }),
  consent_allow_button: () => ({ content: 'Allow', p: {} }),
  consent_deny_button: () => ({ content: 'Deny', p: {} }),
  device_consent: () => ({ content: 'is asking to sign in as you.', p: {} }),
  device_approve_button: () => ({ content: 'Approve', p: {} }),
  device_deny_button: () => ({ content: 'Deny', p: {} }),
  account_list: () => ({ p: {} }),
  totp_qr_code: () => ({ p: {} }),
  totp_secret: () => ({ p: {} }),
}

export function createNode(type: BlockType, overrides: Seed = {}): BlockNode {
  const merged: Seed & { p: BlockProps } = { p: {}, ...DEFAULTS[type](), ...overrides }
  const children = merged.c ?? (CONTAINER_TYPES.has(type) ? [] : undefined)
  return { ...merged, id: crypto.randomUUID(), type, ...(children ? { c: children } : {}) }
}

export function withFreshIds(node: BlockNode): BlockNode {
  return {
    ...node,
    id: crypto.randomUUID(),
    ...(node.c ? { c: node.c.map(withFreshIds) } : {}),
  }
}
