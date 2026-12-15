import type { Schemas } from '@/api/api.client'

export const PAGE_TYPE_IDS = [
  'login',
  'register',
  'totp',
  'forgot_password',
  'reset_password',
  'magic_link_request',
  'magic_link_verify',
  'verify_email',
  'email_verified',
  'totp_setup',
  'device_verify',
  'device_verified',
  'consent',
  'account_chooser',
] as const

export type PageTypeId = (typeof PAGE_TYPE_IDS)[number]

export type PageGroup = 'Sign-in' | 'Passwordless' | 'Email' | 'Setup and devices' | 'Authorisation'

export type PageTypeDef = {
  id: PageTypeId
  label: string
  group: PageGroup
  description: string
}

export const BLOCK_TYPES = [
  'container',
  'card',
  'card-header',
  'card-content',
  'card-footer',
  'spacer',
  'divider',
  'heading',
  'text',
  'image',
  'button',
  'username_input',
  'first_name_input',
  'last_name_input',
  'email_input',
  'password_input',
  'password_confirm_input',
  'totp_input',
  'user_code_input',
  'input',
  'submit_button',
  'forgot_password_link',
  'register_link',
  'back_to_login_link',
  'passkey_button',
  'magic_link_button',
  'identity_providers',
  'form_error_banner',
  'consent_scopes',
  'consent_allow_button',
  'consent_deny_button',
  'device_consent',
  'device_approve_button',
  'device_deny_button',
  'account_list',
  'totp_qr_code',
  'totp_secret',
] as const

export type BlockType = (typeof BLOCK_TYPES)[number]

export type BlockGroup = 'Layout' | 'Content' | 'Form fields' | 'Actions' | 'Page specific'

export type BlockDef = { label: string; group: BlockGroup; icon: string }

export type BlockProps = {
  dir?: string
  gap?: number
  pad?: number
  align?: string
  w?: number
  maxw?: number
  bg?: string
  r?: number
  ta?: string
  level?: number
  fw?: number
  color?: string
  fs?: number
  src?: string
  alt?: string
  h?: number
  th?: number
  href?: string
  variant?: string
  full?: number
  ph?: string
  helper?: string
  name?: string
  type?: string
}

export type PropKey = keyof BlockProps
export type PropValue = string | number

export type NodeType = BlockType | 'foreign'

export type NodeExtras = {
  name?: string
  breakpoints?: Record<string, unknown>
  styles?: Record<string, unknown>
  props?: Record<string, unknown>
}

export type BlockNode = {
  id: string
  type: NodeType
  content?: string
  p: BlockProps
  c?: BlockNode[]
  x?: NodeExtras
  raw?: unknown
}

export type PageDoc = { tree: BlockNode[] }

export type ThemeMode = 'light' | 'dark'

export type FontKey = 'roboto' | 'arial' | 'georgia' | 'mono'

export type Palette = { c: string; bg: string; card: string; text: string }

export type AuthTheme = Palette & {
  radius: number
  font: FontKey
  mode: ThemeMode
  dark: Palette | null
}

export type ThemeSummary = {
  id: string
  name: string
  live: boolean
  tokens: Schemas.ThemeTokens
  customisedPages: PageTypeId[]
}

export type ThemeList = { defaultLive: boolean; themes: ThemeSummary[] }

export type PresetDef = {
  id: string
  label: string
  description: string
  build: () => BlockNode[]
}

export type DropTarget = {
  parentId: string
  index: number
  indicator: { x: number; y: number; w: number; h: number }
}
