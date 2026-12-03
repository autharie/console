export type LoginLayout = 'card' | 'split'

export type LoginTheme = {
  color: string
  background: string
  layout: LoginLayout
  title: string
}

export type LoginMethodKey = 'passkey' | 'google' | 'magic' | 'mfa' | 'reg'

export type LoginMethods = Record<LoginMethodKey, boolean>

export type LoginSettings = {
  logo: string
  theme: LoginTheme
  methods: LoginMethods
}

export type DomainStatus = 'ok' | 'wa'

export type CustomDomain = {
  id: string
  name: string
  status: DomainStatus
  statusLabel: string
  certificate: string | null
}

export type DnsRecord = { type: 'CNAME' | 'TXT'; name: string; value: string }

export type EmailProvider = 'SMTP' | 'Postmark' | 'Amazon SES'

export type PhoneProvider = 'Twilio' | 'Vonage' | 'None'
