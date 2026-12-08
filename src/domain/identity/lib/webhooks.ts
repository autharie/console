import { NOW, fD, fH } from '@/lib/seeded'

import type { ApiEndpoint, Delivery, DeliveryRange, Endpoint, HeaderPair } from '../types'
import { hostOf } from './text'
import { parseDay } from './series'

const DAY = 864e5

export const RETENTION_DAYS = 14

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

export type Health = { tone: 'ok' | 'er' | 'wa' | 'neutral'; label: string }

export function endpointHealth(
  endpoint: Endpoint & Pick<ApiEndpoint, 'phase'>,
  deliveries: readonly Delivery[]
): Health {
  if (endpoint.phase === 'Pending') return { tone: 'wa', label: 'Applying' }
  if (endpoint.phase === 'Failed') return { tone: 'er', label: 'Failed' }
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
  deliveries.filter((d) => d.status === 'er' || d.status === 'wa')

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

export type HeaderDraft = HeaderPair & { kept: boolean }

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

export const summarizeRetryRequests = (ok: number, refused: number) =>
  `${ok} ${ok === 1 ? 'retry' : 'retries'} requested${refused ? `, ${refused} refused` : ''}`
