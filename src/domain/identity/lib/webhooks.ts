import { ID } from '@/domain/shared/data/ids'
import { NOW, fD, fH } from '@/lib/seeded'

import { RETENTION_DAYS } from '../data/webhooks'
import type {
  ApiEndpoint,
  Delivery,
  DeliveryRange,
  Endpoint,
  HeaderPair,
  RetryPolicy,
  ReplaySummary,
} from '../types'
import { hostOf } from './text'
import { parseDay } from './series'

const DAY = 864e5

export const DEFAULT_RETRY = { att: 3, base: 30, max: 300, tot: 60 }

export type EffectiveRetry = typeof DEFAULT_RETRY

export const effectiveRetry = (retry: RetryPolicy | null): EffectiveRetry => ({
  att: retry?.att ?? DEFAULT_RETRY.att,
  base: retry?.base ?? DEFAULT_RETRY.base,
  max: retry?.max ?? DEFAULT_RETRY.max,
  tot: retry?.tot ?? DEFAULT_RETRY.tot,
})

export const formatSeconds = (s: number) =>
  s >= 3600 ? `${+(s / 3600).toFixed(1)} h` : s >= 60 ? `${+(s / 60).toFixed(1)} min` : `${s} s`

export function cumulativeDelay(policy: EffectiveRetry, attempt: number): number {
  let total = 0
  for (let j = 1; j <= attempt; j++) total += Math.min(policy.base * 2 ** (j - 1), policy.max)
  return total
}

export const endpointName = (endpoint: Endpoint) => endpoint.name || hostOf(endpoint.url)

const CODE_LABELS: Record<number, string> = {
  410: '410 Gone',
  500: '500 Server error',
  404: '404 Not found',
  202: '202 Accepted (not 200/201)',
}

export function deliveryLabel(delivery: Pick<Delivery, 'status' | 'code'>): string {
  if (delivery.status === 'ok') return delivery.code === 201 ? '201 Created' : '200 OK'
  if (delivery.status === 'wa') return 'Retrying'
  return CODE_LABELS[delivery.code] ?? 'Timeout'
}

export const deliveryTime = (at: number) => {
  const t = new Date(at)
  return `${fH(t)}:${String(t.getSeconds()).padStart(2, '0')}`
}

export const deliveryMinute = (at: number) => `${fD(new Date(at))}, ${fH(new Date(at))}`

export const deliveryDate = (at: number) => `${fD(new Date(at))}, ${deliveryTime(at)}`

export const clockOf = (delivery?: Pick<Delivery, 'api'>) =>
  delivery?.api ? Date.now() : NOW.getTime()

export function relativeTime(at: number, now: number = NOW.getTime()): string {
  const m = Math.round((now - at) / 6e4)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  if (m < 1440) return `${Math.round(m / 60)} h ago`
  return `${Math.round(m / 1440)} d ago`
}

export const formatDuration = (ms: number) =>
  ms <= 0 ? '—' : ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms} ms`

export type Health = { tone: 'ok' | 'er' | 'wa' | 'neutral'; label: string }

export function endpointHealth(
  endpoint: Endpoint & Pick<ApiEndpoint, 'phase'>,
  deliveries: readonly Delivery[]
): Health {
  if (endpoint.phase === 'Pending') return { tone: 'wa', label: 'Applying' }
  if (endpoint.phase === 'Failed') return { tone: 'er', label: 'Failed' }
  if (!endpoint.enabled) return { tone: 'neutral', label: 'Disabled' }
  const recent = deliveries.filter((d) => d.endpointId === endpoint.id).slice(0, 10)
  if (!recent.length) return { tone: 'neutral', label: 'No deliveries yet' }
  const failed = recent.filter((d) => d.status === 'er').length
  if (failed === 0) return { tone: 'ok', label: 'Healthy' }
  return failed >= 5 ? { tone: 'er', label: 'Failing' } : { tone: 'wa', label: 'Degraded' }
}

export function successRate(endpoint: Endpoint, deliveries: readonly Delivery[]): number | null {
  const rows = deliveries.filter(
    (d) => d.endpointId === endpoint.id && d.at >= clockOf(d) - DAY && d.status !== 'wa'
  )
  if (!rows.length) return null
  return Math.round((rows.filter((d) => d.status === 'ok').length / rows.length) * 100)
}

export const lastDelivery = (endpointId: string, deliveries: readonly Delivery[]) =>
  deliveries.find((d) => d.endpointId === endpointId)

export const withinRetention = (deliveries: readonly Delivery[]) =>
  deliveries.filter((d) => d.at >= clockOf(d) - RETENTION_DAYS * DAY)

export const replayTargets = (deliveries: readonly Delivery[]) =>
  deliveries.filter(
    (d) => (d.status === 'er' || d.status === 'wa') && d.replayResult !== 'ok' && !d.replayOf
  )

export type DeliveryWindow = { a: number; b: number }

const RANGE_DAYS: Record<Exclude<DeliveryRange, 'custom'>, number> = {
  '24h': 1,
  '7d': 7,
  '14d': 14,
}

export function deliveryWindow(range: DeliveryRange, from?: string, to?: string): DeliveryWindow {
  const a = parseDay(from)
  const b = parseDay(to)
  if (range === 'custom' && a && b) return { a: a.getTime(), b: b.getTime() + DAY - 1 }
  const days = range === 'custom' ? 14 : RANGE_DAYS[range]
  return { a: NOW.getTime() - days * DAY, b: Infinity }
}

export function inWindow(deliveries: readonly Delivery[], window: DeliveryWindow) {
  return deliveries.filter((d) => d.at >= window.a && d.at <= window.b)
}

export const summarizeReplays = (s: ReplaySummary) =>
  `${s.ok + s.er} replayed · ${s.ok} succeeded${s.er ? `, ${s.er} failed again` : ''}${
    s.skip ? `, ${s.skip} skipped (endpoint disabled)` : ''
  }`

export const deliveryRef = (id: string) => `evt_${id.replaceAll('-', '').slice(-8)}a`

export function deliveryPayload(delivery: Delivery, user: { name: string; email: string }) {
  const body = {
    id: deliveryRef(delivery.id),
    type: delivery.event,
    created_at: `${new Date(delivery.at).toISOString().slice(0, 19)}Z`,
    realm: 'customers',
    data:
      delivery.event === 'login.failed'
        ? { email: user.email, reason: 'invalid_password', ip: '81.250.3.44' }
        : {
            user: {
              id: `usr_${user.email.length}f3a9c`,
              email: user.email,
              first_name: user.name.split(' ')[0],
            },
          },
  }
  return JSON.stringify(body, null, 2)
}

export function deliveryResponse(delivery: Delivery): string {
  if (delivery.status === 'ok') {
    return delivery.code === 201 ? '{"received":true,"created":true}' : '{"received":true}'
  }
  const bodies: Record<number, string> = {
    404: '{"error":"no such route"}',
    202: '{"queued":true}',
    410: '{"error":"endpoint gone"}',
    500: 'Internal Server Error',
    503: 'Service Unavailable',
  }
  return bodies[delivery.code] ?? ''
}

export type HeaderDraft = HeaderPair & { kept: boolean }

export type RetryDraft = { ra: string; rb: string; rm: string; rt: string }

const retryNumber = (value: string): number | null => {
  const v = value.trim()
  return v === '' || Number.isNaN(Number(v)) ? null : Number(v)
}

export const draftRetry = (d: RetryDraft) => ({
  att: retryNumber(d.ra),
  base: retryNumber(d.rb),
  max: retryNumber(d.rm),
  tot: retryNumber(d.rt),
})

export const draftPolicy = (d: RetryDraft): EffectiveRetry => {
  const r = draftRetry(d)
  return {
    att: r.att ?? DEFAULT_RETRY.att,
    base: r.base ?? DEFAULT_RETRY.base,
    max: r.max ?? DEFAULT_RETRY.max,
    tot: r.tot ?? DEFAULT_RETRY.tot,
  }
}

const RETRY_LIMITS: ReadonlyArray<readonly [keyof RetryDraft, number, number, string]> = [
  ['ra', 1, 10, 'Between 1 and 10'],
  ['rb', 1, 3600, 'Between 1 and 3600 seconds'],
  ['rm', 1, 86400, 'Between 1 and 86400 seconds'],
  ['rt', 1, 1440, 'Between 1 and 1440 minutes'],
]

export function retryErrors(d: RetryDraft): Partial<Record<keyof RetryDraft, string>> {
  const errors: Partial<Record<keyof RetryDraft, string>> = {}
  RETRY_LIMITS.forEach(([key, min, max, message]) => {
    const v = d[key].trim()
    if (v !== '' && (!/^\d+$/.test(v) || Number(v) < min || Number(v) > max)) errors[key] = message
  })
  const r = draftRetry(d)
  if (!errors.rb && !errors.rm && r.base !== null && r.max !== null && r.base > r.max) {
    errors.rb = 'Cannot exceed the max delay'
  }
  return errors
}

const RESERVED_HEADER = /^(content-type|content-length|host|autharie-.*)$/i

export function headerError(headers: readonly HeaderDraft[], previous: readonly HeaderPair[]) {
  const seen = new Set<string>()
  const cleaned: HeaderPair[] = []
  for (const row of headers) {
    const name = row.name.trim()
    if (!name && !row.value) continue
    if (!/^[A-Za-z0-9-]+$/.test(name)) {
      return { error: 'Header names use letters, digits and dashes', headers: cleaned }
    }
    if (RESERVED_HEADER.test(name)) {
      return { error: `${name} is set by Autharie`, headers: cleaned }
    }
    if (seen.has(name.toLowerCase())) {
      return { error: `Header ${name} appears twice`, headers: cleaned }
    }
    seen.add(name.toLowerCase())
    let value = row.value
    if (!value) {
      const old = row.kept ? previous.find((p) => p.name === name) : undefined
      if (!old) return { error: `Give a value for ${name}`, headers: cleaned }
      value = old.value
    }
    cleaned.push({ name, value })
  }
  return { error: '', headers: cleaned }
}

export const retryFromDraft = (d: RetryDraft): RetryPolicy | null => {
  const r = draftRetry(d)
  const entries = Object.entries(r).filter(([, v]) => v !== null) as Array<[string, number]>
  return entries.length ? (Object.fromEntries(entries) as RetryPolicy) : null
}

export const retryToDraft = (retry: RetryPolicy | null): RetryDraft => {
  const v = (n: number | undefined) => (n === undefined ? '' : String(n))
  return { ra: v(retry?.att), rb: v(retry?.base), rm: v(retry?.max), rt: v(retry?.tot) }
}

export const secretTail = (endpointId: string) =>
  Object.entries(ID.hook).find(([, id]) => id === endpointId)?.[0] ?? endpointId.slice(-4)

export const summarizeRetryRequests = (ok: number, refused: number) =>
  `${ok} ${ok === 1 ? 'retry' : 'retries'} requested${refused ? `, ${refused} refused` : ''}`
