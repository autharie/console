import { asOneOf, dropUndefined, parseListSearch } from '@/lib/search'

import { DEFAULT_EMAIL_PROVIDER, DEFAULT_PHONE_PROVIDER } from './data/providers'
import type { EmailProvider, PhoneProvider } from './types'

export const emailProviders = [
  'SMTP',
  'Postmark',
  'Amazon SES',
] as const satisfies ReadonlyArray<EmailProvider>
export const phoneProviders = [
  'Twilio',
  'Vonage',
  'None',
] as const satisfies ReadonlyArray<PhoneProvider>

export type EmailSearch = { provider?: EmailProvider }
export type PhoneSearch = { provider?: PhoneProvider }

export const parseLoginSearch = parseListSearch

export const parseEmailSearch = (raw: Record<string, unknown>): EmailSearch =>
  dropUndefined({ provider: asOneOf(raw.provider, emailProviders, DEFAULT_EMAIL_PROVIDER) })

export const parsePhoneSearch = (raw: Record<string, unknown>): PhoneSearch =>
  dropUndefined({ provider: asOneOf(raw.provider, phoneProviders, DEFAULT_PHONE_PROVIDER) })

export const dnsRecordsFor = (name: string) => {
  const label = name.split('.')[0] ?? name
  return [
    { type: 'CNAME', name: label, value: 'ingress.fr-par-1.autharie.cloud' },
    {
      type: 'TXT',
      name: `_autharie.${label}`,
      value: `autharie-verify=${(name.length * 7919).toString(16)}`,
    },
  ] as const
}
