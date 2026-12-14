import { ICON } from '@/components/mockup/icons'

import {
  BLOCK_TYPES,
  type BlockDef,
  type BlockGroup,
  type BlockType,
  type NodeType,
} from '../types'

export const ICON_PATHS = {
  section: 'M4 5h16v14H4z',
  text: 'M5 6h14M12 6v13M9 19h6',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01',
  button: 'M4 8h16v8H4zM9 12h6',
  divider: 'M4 12h16',
  spacer: 'M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  input: 'M3 8h18v8H3zM7 12h4',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  key: ICON.key,
  shield: ICON.shield,
  user: ICON.user,
  alert: ICON.alert,
  check: ICON.check,
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14v2',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  card: 'M3 6h18v12H3zM3 10h18',
  heading: 'M6 5v14M18 5v14M6 12h12',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  globe:
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18',
  container: 'M4 4h16v16H4zM8 8h8v8H8z',
  x: ICON.x,
} as const

export type IconKey = keyof typeof ICON_PATHS

const isIconKey = (key: string): key is IconKey => key in ICON_PATHS

export const iconPath = (key: string): string =>
  isIconKey(key) ? ICON_PATHS[key] : ICON_PATHS.section

const def = (label: string, group: BlockGroup, icon: string): BlockDef => ({ label, group, icon })

export const BLOCK_LIBRARY: Record<BlockType, BlockDef> = {
  container: def('Container', 'Layout', 'container'),
  card: def('Card', 'Layout', 'card'),
  'card-header': def('Card header', 'Layout', 'section'),
  'card-content': def('Card content', 'Layout', 'section'),
  'card-footer': def('Card footer', 'Layout', 'section'),
  spacer: def('Spacer', 'Layout', 'spacer'),
  divider: def('Divider', 'Layout', 'divider'),
  heading: def('Heading', 'Content', 'heading'),
  text: def('Text', 'Content', 'text'),
  image: def('Image', 'Content', 'image'),
  button: def('Button', 'Content', 'button'),
  username_input: def('Username input', 'Form fields', 'input'),
  first_name_input: def('First name input', 'Form fields', 'input'),
  last_name_input: def('Last name input', 'Form fields', 'input'),
  email_input: def('Email input', 'Form fields', 'input'),
  password_input: def('Password input', 'Form fields', 'input'),
  password_confirm_input: def('Confirm password', 'Form fields', 'input'),
  totp_input: def('TOTP input', 'Form fields', 'input'),
  user_code_input: def('Device code input', 'Form fields', 'input'),
  input: def('Input', 'Form fields', 'input'),
  submit_button: def('Submit button', 'Actions', 'button'),
  forgot_password_link: def('Forgot password', 'Actions', 'link'),
  register_link: def('Register link', 'Actions', 'link'),
  back_to_login_link: def('Back to login', 'Actions', 'link'),
  passkey_button: def('Passkey', 'Actions', 'key'),
  magic_link_button: def('Magic link', 'Actions', 'mail'),
  identity_providers: def('Identity providers', 'Actions', 'globe'),
  form_error_banner: def('Form error', 'Actions', 'alert'),
  consent_scopes: def('Consent scopes', 'Page specific', 'list'),
  consent_allow_button: def('Allow button', 'Page specific', 'check'),
  consent_deny_button: def('Deny button', 'Page specific', 'x'),
  device_consent: def('Device details', 'Page specific', 'shield'),
  device_approve_button: def('Approve button', 'Page specific', 'check'),
  device_deny_button: def('Deny button', 'Page specific', 'x'),
  account_list: def('Account list', 'Page specific', 'user'),
  totp_qr_code: def('TOTP QR code', 'Page specific', 'qr'),
  totp_secret: def('TOTP secret', 'Page specific', 'key'),
}

export const FOREIGN_DEF: BlockDef = {
  label: 'FerrisKey block',
  group: 'Layout',
  icon: 'container',
}

export const defOf = (type: NodeType): BlockDef =>
  type === 'foreign' ? FOREIGN_DEF : BLOCK_LIBRARY[type]

export const BLOCK_GROUPS: ReadonlyArray<BlockGroup> = [
  'Layout',
  'Content',
  'Form fields',
  'Actions',
  'Page specific',
]

export const CONTAINER_TYPES: ReadonlySet<BlockType> = new Set<BlockType>([
  'container',
  'card',
  'card-header',
  'card-content',
  'card-footer',
])

export const blocksOfGroup = (group: BlockGroup): BlockType[] =>
  BLOCK_TYPES.filter((t) => BLOCK_LIBRARY[t].group === group)

export const isBlockType = (value: string): value is BlockType => value in BLOCK_LIBRARY
