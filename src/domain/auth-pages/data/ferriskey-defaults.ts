import type { BlockType } from '../types'

type Defaults = Readonly<Record<string, string>>

const input = (label: string, placeholder: string, type: string, name: string): Defaults => ({
  label,
  placeholder,
  type,
  name,
})

const action = (variant: string, submit: boolean): Defaults => ({
  variant,
  fullWidth: 'true',
  ...(submit ? { submit: 'true' } : {}),
  align: 'center',
})

const link: Defaults = { textAlign: 'center' }

export const FERRISKEY_DEFAULTS: Readonly<Record<BlockType, Defaults>> = {
  container: { direction: 'column', align: 'stretch', gap: '12px', padding: '16px' },
  card: { maxWidth: '440px', align: 'center' },
  'card-header': { textAlign: 'center', gap: '6px' },
  'card-content': { gap: '12px' },
  'card-footer': { direction: 'row', justifyContent: 'flex-end', gap: '8px' },
  heading: { level: '2', textAlign: 'center', fontWeight: '600' },
  text: { textAlign: 'left', fontSize: 'var(--fk-font-base-size, 16px)', lineHeight: '1.5' },
  image: { src: '/logo_ferriskey.png', alt: 'Logo', width: '64px', align: 'center' },
  spacer: { height: '16px' },
  divider: { color: 'var(--fk-color-body-text, #d1d5db)', thickness: '1px', width: '100%' },
  button: { variant: 'primary', href: '#', fullWidth: 'true', align: 'center' },
  input: { label: 'Username', placeholder: '', type: 'text' },
  username_input: input('Username', '', 'text', 'username'),
  first_name_input: input('First name', '', 'text', 'first_name'),
  last_name_input: input('Last name', '', 'text', 'last_name'),
  email_input: input('Email', 'you@example.com', 'text', 'email'),
  password_input: input('Password', '', 'password', 'password'),
  password_confirm_input: input('Confirm password', '', 'password', 'password_confirm'),
  totp_input: input('One-time code', '123 456', 'text', 'totp'),
  user_code_input: input('Enter the code shown on your device', 'XXXX-XXXX', 'text', 'user_code'),
  device_consent: { label: 'is asking to sign in as you.', placeholder: 'It will be granted' },
  submit_button: action('primary', true),
  device_approve_button: action('primary', true),
  device_deny_button: action('outline', false),
  consent_scopes: { label: 'is requesting access to your account.' },
  consent_allow_button: action('primary', true),
  consent_deny_button: action('outline', false),
  account_list: { useAnotherLabel: 'Use another account', signedOutLabel: 'Signed out' },
  identity_providers: { separatorLabel: 'Or continue with', buttonLabel: 'Continue with' },
  magic_link_button: action('outline', false),
  passkey_button: action('outline', false),
  forgot_password_link: link,
  back_to_login_link: link,
  register_link: link,
  totp_qr_code: { size: '180', align: 'center' },
  totp_secret: { align: 'center' },
  form_error_banner: { variant: 'destructive' },
}
