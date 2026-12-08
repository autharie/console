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
  list?: string[]
  app?: string
}

export type PropKey = keyof BlockProps
export type PropValue = string | number | string[]

export type BlockNode = {
  id: string
  type: BlockType
  content?: string
  p: BlockProps
  c?: BlockNode[]
}

export type VerticalAlign = 'center' | 'top'

export type ThemeMode = 'light' | 'dark'

export type FontKey = 'roboto' | 'arial' | 'georgia' | 'mono'

export type AuthTheme = {
  c: string
  bg: string
  card: string
  text: string
  radius: number
  font: FontKey
  mode: ThemeMode
}

export type PublishState = 'draft' | 'changed' | 'live'

export type ThemeState = {
  theme: AuthTheme
  live: PublishState
}

export type ThemeSnapshot = ThemeState & { syncing: boolean; failure: string | null }

export type PresetDef = {
  id: string
  label: string
  description: string
  build: () => BlockNode[]
}
