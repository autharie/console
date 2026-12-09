export type DomainStatus = 'pending' | 'verified'

export type DnsRecord = { type: 'CNAME' | 'TXT'; name: string; value: string }

export type CustomDomain = {
  id: string
  name: string
  status: DomainStatus
  records: DnsRecord[]
  lastCheckedAt: string | null
  lastError: string | null
  verifiedAt: string | null
  createdAt: string
}

export type NameCheck = { ok: true; name: string } | { ok: false; message: string }

const MAX_NAME = 233
const MAX_LABEL = 63
const LABEL = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/
const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS
const JUST_NOW_MS = 30_000

const fail = (field: string): never => {
  throw new Error(`Malformed custom domain response: ${field}`)
}

const record = (value: unknown, field: string): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : fail(field)

const text = (value: unknown, field: string): string =>
  typeof value === 'string' ? value : fail(field)

const nullableText = (value: unknown, field: string): string | null =>
  value === null || value === undefined ? null : text(value, field)

const recordOf = (raw: unknown): DnsRecord => {
  const r = record(raw, 'records[]')
  const type = r.type === 'CNAME' || r.type === 'TXT' ? r.type : fail('records.type')
  return { type, name: text(r.name, 'records.name'), value: text(r.value, 'records.value') }
}

const domainOf = (raw: unknown): CustomDomain => {
  const d = record(raw, 'data')
  const status = d.status === 'pending' || d.status === 'verified' ? d.status : fail('status')
  if (!Array.isArray(d.records)) fail('records')
  return {
    id: text(d.id, 'id'),
    name: text(d.name, 'name'),
    status,
    records: (d.records as unknown[]).map(recordOf),
    lastCheckedAt: nullableText(d.last_checked_at, 'last_checked_at'),
    lastError: nullableText(d.last_error, 'last_error'),
    verifiedAt: nullableText(d.verified_at, 'verified_at'),
    createdAt: text(d.created_at, 'created_at'),
  }
}

export const parseCustomDomain = (body: unknown): CustomDomain =>
  domainOf(record(body, 'body').data)

export function parseCustomDomains(body: unknown): CustomDomain[] {
  const data = record(body, 'body').data
  return Array.isArray(data) ? (data as unknown[]).map(domainOf) : fail('data')
}

export function checkDomainName(raw: string): NameCheck {
  const name = raw.trim().toLowerCase().replace(/\.$/, '')
  if (!name) return { ok: false, message: 'Enter a domain like login.example.com' }
  if (name.includes('*')) return { ok: false, message: 'Wildcard domains are not supported' }
  if (name.length > MAX_NAME) return { ok: false, message: 'The domain is too long' }
  const labels = name.split('.')
  if (labels.length < 2) return { ok: false, message: 'Enter a domain like login.example.com' }
  if (/^\d+$/.test(labels[labels.length - 1] ?? ''))
    return { ok: false, message: 'Enter a domain name, not an IP address' }
  for (const label of labels) {
    if (label.length > MAX_LABEL)
      return { ok: false, message: 'Each part of the domain is at most 63 characters' }
    if (!LABEL.test(label))
      return {
        ok: false,
        message:
          'Use letters, digits and hyphens in each part, not starting or ending with a hyphen',
      }
  }
  return { ok: true, name }
}

export const statusLabel = (status: DomainStatus): string =>
  status === 'verified' ? 'Verified' : 'Waiting for DNS'

export function checkedLabel(at: string | null, now: number): string {
  if (at === null) return 'Not checked yet'
  const time = Date.parse(at)
  if (Number.isNaN(time)) return 'Unknown'
  const age = now - time
  if (age < JUST_NOW_MS) return 'Just now'
  if (age < HOUR_MS) return `${Math.floor(age / MINUTE_MS)} min ago`
  if (age < DAY_MS) return `${Math.floor(age / HOUR_MS)} h ago`
  return `${Math.floor(age / DAY_MS)} d ago`
}

export const verifyFailureMessage = (status: number, message: string): string =>
  status === 429 ? 'Checked a moment ago. Wait a few seconds and try again.' : message
