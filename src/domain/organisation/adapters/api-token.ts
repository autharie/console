import { formatAgo } from '@/domain/shared/adapters/date'

import { formatFullDay } from './format'

export type ApiToken = {
  id: string
  name: string
  roleId: string
  roleName: string
  createdBy: { id: string; name: string }
  createdAt: string
  expiresAt: string | null
  lastUsedAt: string | null
}

export type CreatedApiToken = ApiToken & { secret: string }

export type TokenRow = {
  id: string
  name: string
  role: string
  createdBy: string
  lastUsed: string
  expires: string
}

export type TokenExpiry = '30' | '90' | '365' | 'never'

export const EXPIRY_CHOICES: ReadonlyArray<{ value: TokenExpiry; label: string }> = [
  { value: '30', label: 'In 30 days' },
  { value: '90', label: 'In 90 days' },
  { value: '365', label: 'In 1 year' },
  { value: 'never', label: 'Never' },
]

export const isTokenExpiry = (value: string): value is TokenExpiry =>
  EXPIRY_CHOICES.some((c) => c.value === value)

export const expiryDays = (expiry: TokenExpiry): number | null =>
  expiry === 'never' ? null : Number(expiry)

const fail = (what: string): never => {
  throw new Error(`Unexpected API token response: ${what}`)
}

const record = (value: unknown, what: string): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : fail(what)

const text = (value: unknown, what: string): string =>
  typeof value === 'string' ? value : fail(what)

const nullableText = (value: unknown, what: string): string | null =>
  value === null ? null : text(value, what)

export function parseApiToken(value: unknown): ApiToken {
  const body = record(value, 'token')
  const creator = record(body.created_by, 'created_by')
  return {
    id: text(body.id, 'id'),
    name: text(body.name, 'name'),
    roleId: text(body.role_id, 'role_id'),
    roleName: text(body.role_name, 'role_name'),
    createdBy: {
      id: text(creator.id, 'created_by.id'),
      name: text(creator.name, 'created_by.name'),
    },
    createdAt: text(body.created_at, 'created_at'),
    expiresAt: nullableText(body.expires_at, 'expires_at'),
    lastUsedAt: nullableText(body.last_used_at, 'last_used_at'),
  }
}

export function parseApiTokens(value: unknown): ApiToken[] {
  const data = record(value, 'list').data
  return Array.isArray(data) ? data.map(parseApiToken) : fail('data')
}

export function parseCreatedApiToken(value: unknown): CreatedApiToken {
  const data = record(record(value, 'created').data, 'data')
  const secret = text(data.secret, 'secret')
  if (!secret) fail('secret')
  return { ...parseApiToken(data), secret }
}

export const lastUsedLabel = (iso: string | null, now: number) =>
  iso ? formatAgo(iso, now) : 'Never'

export const expiryLabel = (iso: string | null) => (iso ? formatFullDay(iso) : 'Never')

export const toTokenRow = (token: ApiToken, now: number): TokenRow => ({
  id: token.id,
  name: token.name,
  role: token.roleName,
  createdBy: token.createdBy.name,
  lastUsed: lastUsedLabel(token.lastUsedAt, now),
  expires: expiryLabel(token.expiresAt),
})
