import { asOneOf, dropUndefined, parseListSearch, type ListSearch } from '@/lib/search'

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

export type DomainsSearch = Pick<ListSearch, 'sheet'>
export type EmailSearch = { provider?: EmailProvider }
export type PhoneSearch = { provider?: PhoneProvider }

export const parseLoginSearch = parseListSearch

export const parseDomainsSearch = (raw: Record<string, unknown>): DomainsSearch =>
  dropUndefined({ sheet: asOneOf(raw.sheet, ['newdomain'] as const) })

export const parseEmailSearch = (raw: Record<string, unknown>): EmailSearch =>
  dropUndefined({ provider: asOneOf(raw.provider, emailProviders, DEFAULT_EMAIL_PROVIDER) })

export const parsePhoneSearch = (raw: Record<string, unknown>): PhoneSearch =>
  dropUndefined({ provider: asOneOf(raw.provider, phoneProviders, DEFAULT_PHONE_PROVIDER) })
