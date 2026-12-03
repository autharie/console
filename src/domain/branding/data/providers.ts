import type { EmailProvider, PhoneProvider } from '../types'

export const EMAIL_PROVIDERS: ReadonlyArray<{ value: EmailProvider; hint: string }> = [
  { value: 'SMTP', hint: 'Any SMTP server' },
  { value: 'Postmark', hint: 'API key' },
  { value: 'Amazon SES', hint: 'IAM credentials' },
]

export const PHONE_PROVIDERS: ReadonlyArray<{ value: PhoneProvider; hint: string }> = [
  { value: 'Twilio', hint: 'Account SID and token' },
  { value: 'Vonage', hint: 'API key' },
  { value: 'None', hint: 'SMS turned off' },
]

export const SES_REGIONS = ['eu-west-3', 'eu-central-1'] as const

export const DEFAULT_EMAIL_PROVIDER: EmailProvider = 'SMTP'
export const DEFAULT_PHONE_PROVIDER: PhoneProvider = 'None'
