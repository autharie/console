import type { Pt } from '@/lib/seeded'

import type { Revenue, RevenueEvent, RevenueMovement, RevenuePoint } from './adapters/revenue'
import { formatStamp } from './adapters/format'

export type Tone = 'ok' | 'er' | 'neutral'

export type Delta = { text: string; tone: Tone }

const MINUS = '−'

const WHOLE = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const CENTS = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export const eur = (minor: number): string =>
  minor % 100 === 0 ? WHOLE.format(minor / 100) : CENTS.format(minor / 100)

export const signedEur = (minor: number): string =>
  minor === 0 ? eur(0) : `${minor > 0 ? '+' : MINUS}${eur(Math.abs(minor))}`

export const arpaOf = (mrrMinor: number, customers: number): number =>
  customers > 0 ? Math.floor(mrrMinor / customers) : 0

const toneOf = (change: number): Tone => (change > 0 ? 'ok' : change < 0 ? 'er' : 'neutral')

export function deltaOf(current: number, previous: number): Delta {
  if (previous === 0) {
    return current === 0 ? { text: '0%', tone: 'neutral' } : { text: 'new', tone: 'ok' }
  }
  const percent = Math.round(((current - previous) / previous) * 1000) / 10
  const body = `${Math.abs(percent)}%`
  if (percent === 0) return { text: '0%', tone: 'neutral' }
  return { text: `${percent > 0 ? '+' : MINUS}${body}`, tone: toneOf(percent) }
}

export type Tiles = {
  mrr: { value: string; delta: Delta }
  arr: { value: string; delta: Delta }
  arpa: { value: string; delta: Delta }
  customers: { value: string; delta: Delta }
}

export function tilesOf(r: Revenue): Tiles {
  const previousArr = r.previous.mrrMinor * 12
  const previousArpa = arpaOf(r.previous.mrrMinor, r.previous.customers)
  return {
    mrr: { value: eur(r.mrrMinor), delta: deltaOf(r.mrrMinor, r.previous.mrrMinor) },
    arr: { value: eur(r.arrMinor), delta: deltaOf(r.arrMinor, previousArr) },
    arpa: { value: eur(r.arpaMinor), delta: deltaOf(r.arpaMinor, previousArpa) },
    customers: {
      value: r.customers.toLocaleString('en-US'),
      delta: deltaOf(r.customers, r.previous.customers),
    },
  }
}

export const movementNet = (m: RevenueMovement): number =>
  m.newMinor + m.expansionMinor - m.contractionMinor - m.churnMinor

export type MovementRow = { label: string; minor: number; sign: 1 | -1; tone: string }

export function movementRows(m: RevenueMovement): MovementRow[] {
  const net = movementNet(m)
  return [
    { label: 'New', minor: m.newMinor, sign: 1, tone: 'bg-ok' },
    { label: 'Expansion', minor: m.expansionMinor, sign: 1, tone: 'bg-ok' },
    { label: 'Contraction', minor: m.contractionMinor, sign: -1, tone: 'bg-er' },
    { label: 'Churn', minor: m.churnMinor, sign: -1, tone: 'bg-er' },
    {
      label: 'Net new MRR',
      minor: Math.abs(net),
      sign: net >= 0 ? 1 : -1,
      tone: net >= 0 ? 'bg-brand' : 'bg-er',
    },
  ]
}

export function eventText(e: RevenueEvent): string {
  const tier = e.tierName ?? e.tierCode ?? ''
  switch (e.kind) {
    case 'new':
      return `subscribed to ${tier}`
    case 'changed':
      return `changed to ${tier}`
    case 'ended':
      return `stopped ${tier}`
    case 'payment_failed':
      return 'payment failed'
  }
}

export type EventRow = {
  key: string
  customer: string
  text: string
  amount: string
  tone: Tone
  date: string
}

export function eventRows(events: RevenueEvent[]): EventRow[] {
  return events.map((e, i) => ({
    key: `${e.at}-${e.organisationId}-${i}`,
    customer: e.organisationName || 'Deleted organisation',
    text: eventText(e),
    amount: signedEur(e.amountMinor),
    tone: toneOf(e.amountMinor),
    date: formatStamp(e.at),
  }))
}

export const seriesPoints = (series: RevenuePoint[]): Pt[] =>
  series.map((p) => ({ t: new Date(`${p.date}T00:00:00Z`), v: p.mrrMinor / 100 }))

export const isEmptyRevenue = (r: Revenue): boolean => r.mrrMinor === 0 && r.events.length === 0

const DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

export const dayLabel = (t: Date): string => DAY.format(t)
