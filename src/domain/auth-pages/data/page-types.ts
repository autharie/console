import type { PageGroup, PageTypeDef, PageTypeId } from '../types'

export const PAGE_TYPES: ReadonlyArray<PageTypeDef> = [
  {
    id: 'login',
    label: 'Login',
    group: 'Sign-in',
    description: 'Email and password, plus social sign-in',
  },
  { id: 'register', label: 'Register', group: 'Sign-in', description: 'Self-registration form' },
  {
    id: 'totp',
    label: 'Two-factor code',
    group: 'Sign-in',
    description: 'One-time code from an authenticator app',
  },
  {
    id: 'forgot_password',
    label: 'Forgot password',
    group: 'Sign-in',
    description: 'Asks for the email to send a reset link to',
  },
  {
    id: 'reset_password',
    label: 'Reset password',
    group: 'Sign-in',
    description: 'Choose a new password',
  },
  {
    id: 'magic_link_request',
    label: 'Magic link request',
    group: 'Passwordless',
    description: 'Asks for the email to send a sign-in link to',
  },
  {
    id: 'magic_link_verify',
    label: 'Magic link check',
    group: 'Passwordless',
    description: 'Landing page of the link in the email',
  },
  {
    id: 'verify_email',
    label: 'Verify email',
    group: 'Email',
    description: 'Asks to confirm the address',
  },
  {
    id: 'email_verified',
    label: 'Email verified',
    group: 'Email',
    description: 'Shown once the address is confirmed',
  },
  {
    id: 'totp_setup',
    label: 'Authenticator setup',
    group: 'Setup and devices',
    description: 'QR code and first code',
  },
  {
    id: 'device_verify',
    label: 'Device code',
    group: 'Setup and devices',
    description: 'Enter the code shown on the device',
  },
  {
    id: 'device_verified',
    label: 'Device approved',
    group: 'Setup and devices',
    description: 'Result of approving a device',
  },
  {
    id: 'consent',
    label: 'Consent',
    group: 'Authorisation',
    description: 'What an application asks to access',
  },
  {
    id: 'account_chooser',
    label: 'Account chooser',
    group: 'Authorisation',
    description: 'Pick which account to continue with',
  },
]

export const PAGE_GROUPS: ReadonlyArray<PageGroup> = [
  'Sign-in',
  'Passwordless',
  'Email',
  'Setup and devices',
  'Authorisation',
]

export const REQUIRED_BLOCKS: Record<PageTypeId, ReadonlyArray<string>> = {
  login: ['email_input|username_input', 'password_input', 'submit_button'],
  register: ['email_input', 'password_input', 'submit_button'],
  totp: ['totp_input', 'submit_button'],
  forgot_password: ['email_input', 'submit_button'],
  reset_password: ['password_input', 'password_confirm_input', 'submit_button'],
  magic_link_request: ['email_input', 'submit_button'],
  magic_link_verify: ['submit_button'],
  verify_email: ['submit_button'],
  email_verified: ['button'],
  totp_setup: ['totp_qr_code', 'totp_input', 'submit_button'],
  device_verify: ['user_code_input', 'submit_button'],
  device_verified: ['heading'],
  consent: ['consent_scopes', 'consent_allow_button', 'consent_deny_button'],
  account_chooser: ['account_list'],
}

export const DEFAULT_PRESETS: Record<PageTypeId, ReadonlyArray<string>> = {
  login: ['sign-in-card', 'or-continue-with'],
  register: ['register-card'],
  totp: ['totp-card'],
  forgot_password: ['forgot-password-card'],
  reset_password: ['reset-password-card'],
  magic_link_request: ['magic-link-request-card'],
  magic_link_verify: ['magic-link-verify-card'],
  verify_email: ['verify-email-card'],
  email_verified: ['email-verified-card'],
  totp_setup: ['totp-setup-card'],
  device_verify: ['device-verify-card'],
  device_verified: ['device-verified-card'],
  consent: ['consent-card'],
  account_chooser: ['account-chooser-card'],
}

export const pageTypeOf = (id: string): PageTypeDef =>
  PAGE_TYPES.find((p) => p.id === id) ?? PAGE_TYPES[0]

export const isPageTypeId = (id: string): id is PageTypeId => PAGE_TYPES.some((p) => p.id === id)
