import { rnd, setSeed, short, type Pt } from '@/lib/seeded'

import { PAID_OFFERS } from './data/billing'
import { genAt, lowResolution, type Window } from './range'
import type { BillingOffer, OfferKey } from './types'

export type ActivityMetric = {
  key: string
  label: string
  unit: string
  perDay: number
  direction: 1 | -1
  unique: boolean
  lowResolution: boolean
}

const metric = (
  key: string,
  label: string,
  unit: string,
  perDay: number,
  direction: 1 | -1,
  unique: boolean,
  lowResolution: boolean
): ActivityMetric => ({ key, label, unit, perDay, direction, unique, lowResolution })

export const ACTIVITY_METRICS: ActivityMetric[] = [
  metric('sig', 'Sign-ins', 'sign-ins', 31000, 1, false, false),
  metric('usr', 'Active users', 'active users', 9400, 1, true, false),
  metric('req', 'API requests', 'requests', 210000, 1, false, false),
  metric('dep', 'Deployments created', 'deployments', 14, 1, false, true),
  metric('tix', 'Support tickets', 'tickets', 22, -1, false, true),
  metric('fail', 'Failed provisions', 'failures', 3, -1, false, true),
]

export const ACTIVITY_KEYS = ACTIVITY_METRICS.map((m) => m.key)

export const activityValue = (m: ActivityMetric, days: number): number =>
  m.unique
    ? Math.round(38000 * Math.pow(days / 30, 0.45))
    : Math.max(0, Math.round(m.perDay * days))

export const activityDelta = (m: ActivityMetric, days: number): number =>
  (((m.key.charCodeAt(1) * 37 + Math.round(days)) % 25) - 9) / 2

export const activitySeed = (key: string, w: Window): number =>
  key.split('').reduce((acc, c) => acc * 31 + c.charCodeAt(0), 7) +
  Math.round(w.days * 7) +
  (Math.round(w.a / 864e5) % 89)

export function activitySeries(m: ActivityMetric, w0: Window) {
  const w = lowResolution(w0, m.lowResolution)
  return { w, pts: genAt(w.b, w.n, w.step, activityValue(m, w.days), activitySeed(m.key, w)) }
}

export function overviewTiles(w: Window) {
  const lw = lowResolution(w, true)
  const actions = genAt(lw.b, lw.n, lw.step, Math.round(4 * w.days), activitySeed('act', lw))
  const cpu = genAt(w.b, w.n, w.step, w.n * 70, activitySeed('cpu', w)).map((p) => ({
    t: p.t,
    v: Math.min(96, Math.max(38, p.v - 10)),
  }))
  const provisioning = genAt(w.b, w.n, w.step, w.n * 9, activitySeed('prov', w))
  const average = (pts: Pt[]) => Math.round(pts.reduce((acc, p) => acc + p.v, 0) / pts.length)
  return {
    actions,
    actionTotal: actions.reduce((acc, p) => acc + p.v, 0),
    cpu,
    cpuAverage: average(cpu),
    provisioning,
    provisioningAverage: average(provisioning),
  }
}

export type BillingMetricKey = 'mrr' | 'subs' | 'new' | 'churn'

export type BillingMetric = {
  key: BillingMetricKey
  label: string
  unit: string
  direction: 1 | -1
}

export const BILLING_METRICS: BillingMetric[] = [
  { key: 'mrr', label: 'MRR', unit: '€', direction: 1 },
  { key: 'subs', label: 'Paying customers', unit: 'customers', direction: 1 },
  { key: 'new', label: 'New sales', unit: '€ of new MRR', direction: 1 },
  { key: 'churn', label: 'Churned MRR', unit: '€ lost', direction: -1 },
]

export const BILLING_METRIC_KEYS = BILLING_METRICS.map((m) => m.key)

export const eur = (n: number): string =>
  `€${n >= 1e4 ? short(n) : Math.round(n).toLocaleString('en-US')}`

export const offersFor = (selected: OfferKey | undefined): BillingOffer[] =>
  selected ? PAID_OFFERS.filter((o) => o.key === selected) : PAID_OFFERS

const sum = (offers: BillingOffer[], fn: (o: BillingOffer) => number) =>
  offers.reduce((acc, o) => acc + fn(o), 0)

export const mrrOf = (o: BillingOffer, ago: number) =>
  o.customers * o.price * Math.max(0.2, 1 - (o.growth * ago) / 30)
export const subsOf = (o: BillingOffer, ago: number) =>
  o.customers * Math.max(0.2, 1 - (o.growth * ago) / 30)
export const flowOf = (o: BillingOffer, days: number) =>
  ((o.customers * o.price * o.growth * days) / 30) * 1.7
export const churnOf = (o: BillingOffer, days: number) =>
  (o.customers * o.price * 0.016 * days) / 30

export const totalMrr = (offers: BillingOffer[]) => sum(offers, (o) => mrrOf(o, 0))
export const totalCustomers = (offers: BillingOffer[]) => sum(offers, (o) => o.customers)
export const totalNew = (offers: BillingOffer[], days: number) =>
  sum(offers, (o) => flowOf(o, days))
export const totalChurn = (offers: BillingOffer[], days: number) =>
  sum(offers, (o) => churnOf(o, days))

export function levelSeries(w: Window, fn: (ago: number) => number): Pt[] {
  const n = Math.min(w.n, 60)
  setSeed(w.n * 7 + (Math.round(w.a / 864e5) % 53))
  return Array.from({ length: n }, (_, i) => {
    const t = new Date(w.a + ((w.b - w.a) * i) / (n - 1))
    const ago = (w.b - t.getTime()) / 864e5
    return { t, v: Math.round(fn(ago) * (0.992 + rnd() * 0.016)) }
  })
}

export const dailyWindow = (w: Window): Window =>
  w.step < 864e5 ? { ...w, step: 864e5, n: Math.max(7, Math.round(w.days)) } : w

export function billingSeries(key: BillingMetricKey, w: Window, offers: BillingOffer[]) {
  const lv = dailyWindow(w)
  if (key === 'mrr') {
    return { lv, pts: levelSeries(lv, (a) => sum(offers, (o) => mrrOf(o, a))) }
  }
  if (key === 'subs') {
    return { lv, pts: levelSeries(lv, (a) => sum(offers, (o) => subsOf(o, a))) }
  }
  const total = key === 'new' ? totalNew(offers, w.days) : totalChurn(offers, w.days)
  return {
    lv,
    pts: genAt(lv.b, lv.n, lv.step, Math.round(total), key.charCodeAt(0) * 13 + Math.round(w.days)),
  }
}

export function billingTabValues(
  offers: BillingOffer[],
  days: number
): Record<BillingMetricKey, string> {
  return {
    mrr: eur(totalMrr(offers)),
    subs: Math.round(sum(offers, (o) => subsOf(o, 0))).toLocaleString('en-US'),
    new: eur(totalNew(offers, days)),
    churn: eur(totalChurn(offers, days)),
  }
}

export function billingDelta(m: BillingMetric, offers: BillingOffer[], days: number): number {
  if (m.direction > 0 && m.key !== 'new') {
    const weighted = sum(offers, (o) => o.price * o.customers * o.growth)
    const base = Math.max(
      1,
      sum(offers, (o) => o.price * o.customers)
    )
    return Math.round((((weighted / base) * days) / 30) * 100 * 10) / 10 || 2.4
  }
  return (((m.key.charCodeAt(0) * 17 + Math.round(days)) % 19) - 4) / 2
}

export function stackSeries(w: Window) {
  const nb = Math.min(Math.max(7, Math.round(w.days)), 30)
  const step = (w.b - w.a) / nb
  const columns = Array.from({ length: nb }, (_, i) => new Date(w.a + step * (i + 1)))
  const series = PAID_OFFERS.map((o, k) =>
    genAt(
      w.b,
      nb,
      step,
      Math.round(flowOf(o, w.days)),
      o.key.charCodeAt(0) * 7 + k + Math.round(w.days)
    ).map((p) => p.v)
  )
  const totals = columns.map((_, i) => series.reduce((acc, s) => acc + s[i], 0))
  return { columns, series, totals, max: Math.max(...totals, 1) }
}

export function movement(offers: BillingOffer[], days: number) {
  const created = totalNew(offers, days)
  const churn = totalChurn(offers, days)
  const expansion = created * 0.35
  const contraction = churn * 0.18
  const net = created + expansion - contraction - churn
  return { created, expansion, contraction, churn, net }
}

export function growthTile(w: Window, offers: BillingOffer[], mrr: number) {
  const d = Math.max(w.days, 7)
  const pts = levelSeries({ ...w, step: 864e5, n: Math.min(60, Math.max(7, Math.round(d))) }, (a) =>
    sum(offers, (o) => mrrOf(o, a))
  )
  const growth = Math.round((mrr / pts[0].v - 1) * 1000) / 10
  const target = 900000
  return { pts, growth, target, targetPercent: (mrr * 12 * 100) / target }
}
