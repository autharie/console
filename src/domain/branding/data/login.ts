import type { LoginMethodKey, LoginSettings } from '../types'

export const PRIMARY_COLOURS = ['#5B3CE6', '#0E7C66', '#1D4ED8', '#C2410C', '#111827'] as const

export const BACKGROUND_COLOURS = ['#F4F2F5', '#FFFFFF', '#EEF6F3', '#0F0E15'] as const

export const DARK_BACKGROUND = '#0F0E15'

export const PREVIEW_CARD = {
  dark: { background: '#1A1820', color: '#F4F2F7' },
  light: { background: '#FFFFFF', color: '#221F27' },
} as const

export const PREVIEW_HOST = 'auth.acme-sante.fr/realms/customers'

export const LOGIN_METHODS: ReadonlyArray<readonly [LoginMethodKey, string]> = [
  ['passkey', 'Passkeys'],
  ['google', 'Google'],
  ['magic', 'Magic link by email'],
  ['mfa', 'Require MFA for practitioners'],
  ['reg', 'Allow self-registration'],
]

export const INITIAL_LOGIN: LoginSettings = {
  logo: 'acme-logo.svg · 4 KB',
  theme: {
    color: '#5B3CE6',
    background: '#F4F2F5',
    layout: 'card',
    title: 'Sign in to Acme Santé',
  },
  methods: { passkey: true, google: true, magic: false, mfa: true, reg: true },
}
