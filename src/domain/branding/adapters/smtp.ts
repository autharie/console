import type { Schemas } from '@/api/api.client'

import type { EmailValues } from '../pages/ui/email-page'

export const PASSWORD_MASK = '••••••••••'

export type SmtpBadge = { tone: 'ok' | 'in' | 'er'; label: string }

const TLS_PORT = 465
const STARTTLS_PORT = 587
const FROM_PATTERN = /^\s*(.*?)\s*<([^<>]+)>\s*$/

export function encryptionFor(port: number): Schemas.SmtpEncryption {
  if (port === TLS_PORT) return 'tls'
  if (port === STARTTLS_PORT) return 'starttls'
  return 'none'
}

export function splitFrom(from: string): { name: string; email: string } {
  const match = FROM_PATTERN.exec(from)
  if (!match) return { name: '', email: from.trim() }
  return { name: match[1].replace(/^"(.*)"$/, '$1'), email: match[2].trim() }
}

export const joinFrom = (name: string, email: string): string =>
  name ? `${name} <${email}>` : email

export function valuesFromSmtp(view: Schemas.SmtpView | null, base: EmailValues): EmailValues {
  if (!view) return { ...base, host: '', port: '', username: '', password: '', from: '' }
  return {
    ...base,
    host: view.host,
    port: String(view.port),
    username: view.username,
    password: view.password_set ? PASSWORD_MASK : '',
    from: joinFrom(view.from_name, view.from_email),
  }
}

export function smtpBodyFromValues(values: EmailValues): Schemas.SmtpRequestBody {
  const port = Number.parseInt(values.port, 10)
  const from = splitFrom(values.from)
  const keepPassword = values.password === '' || values.password === PASSWORD_MASK
  return {
    host: values.host.trim(),
    port,
    encryption: encryptionFor(port),
    username: values.username,
    from_email: from.email,
    from_name: from.name,
    ...(keepPassword ? {} : { password: values.password }),
  }
}

export function smtpBadge(state: Schemas.SmtpState): SmtpBadge {
  if (state.phase === 'Applied') return { tone: 'ok', label: 'Applied' }
  if (state.phase === 'Pending') return { tone: 'in', label: 'Pending' }
  return { tone: 'er', label: `Failed: ${state.message}` }
}
