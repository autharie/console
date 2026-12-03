import { fD, type Pt } from '@/lib/seeded'

import { BILLING_OFFERS, PAID_OFFERS, SALES_EVENTS } from './data/billing'
import {
  BILLING_METRICS,
  billingDelta,
  billingSeries,
  billingTabValues,
  eur,
  growthTile,
  mrrOf,
  movement,
  offersFor,
  stackSeries,
  totalCustomers,
  totalMrr,
  type BillingMetricKey,
} from './metrics'
import { labelsOf, windowOf, type RangeSelection } from './range'
import type { MetricTab } from './pages/ui/metric-tabs'
import type { BillingOffer, OfferKey, SalesEvent } from './types'

export type MovementRow = { label: string; value: number; sign: 1 | -1; tone: string }

export type BillingView = {
  days: number
  mrr: number
  tiles: {
    mrr: number
    growth: number
    pts: Pt[]
    arr: number
    target: number
    targetPercent: number
    projected: number
    arpa: number
    perOffer: { name: string; price: number; swatch: string }[]
  }
  tabs: MetricTab[]
  chart: {
    pts: Pt[]
    zoom: boolean
    unit: string
    lab: (t: Date) => string
    full: (t: Date) => string
  }
  stack: {
    columns: { tip: string; heights: { swatch: string; height: number; offer: OfferKey }[] }[]
  }
  movement: MovementRow[]
  offerRows: {
    offer: BillingOffer
    mrr: number
    share: number
    change: number
  }[]
  events: SalesEvent[]
}

const movementRows = (offers: BillingOffer[], days: number): MovementRow[] => {
  const m = movement(offers, days)
  return [
    { label: 'New', value: m.created, sign: 1, tone: 'bg-ok' },
    { label: 'Expansion', value: m.expansion, sign: 1, tone: 'bg-ok' },
    { label: 'Contraction', value: m.contraction, sign: -1, tone: 'bg-er' },
    { label: 'Churn', value: m.churn, sign: -1, tone: 'bg-er' },
    {
      label: 'Net new MRR',
      value: Math.abs(m.net),
      sign: m.net >= 0 ? 1 : -1,
      tone: m.net >= 0 ? 'bg-brand' : 'bg-er',
    },
  ]
}

export function buildBillingView(
  selection: RangeSelection,
  offer: OfferKey | undefined,
  bm: BillingMetricKey
): BillingView {
  const w = windowOf(selection)
  const offers = offersFor(offer)
  const days = w.days
  const mrr = totalMrr(offers)
  const values = billingTabValues(offers, days)
  const { lv, pts } = billingSeries(bm, w, offers)
  const unit = BILLING_METRICS.find((m) => m.key === bm)?.unit ?? ''
  const growth = growthTile(w, offers, mrr)
  const stack = stackSeries(w)
  const allMrr = BILLING_OFFERS.reduce((acc, o) => acc + mrrOf(o, 0), 0)
  const labels = labelsOf(lv)
  return {
    days,
    mrr,
    tiles: {
      mrr,
      growth: growth.growth,
      pts: growth.pts,
      arr: mrr * 12,
      target: growth.target,
      targetPercent: growth.targetPercent,
      projected: mrr * 12 * 1.18,
      arpa: mrr / totalCustomers(offers),
      perOffer: offers.map((o) => ({ name: o.name, price: o.price, swatch: o.swatch })),
    },
    tabs: BILLING_METRICS.map((m) => {
      const delta = billingDelta(m, offers, days)
      return {
        key: m.key,
        label: m.label,
        value: values[m.key],
        delta,
        good: delta >= 0 === m.direction > 0,
      }
    }),
    chart: {
      pts,
      zoom: bm === 'mrr' || bm === 'subs',
      unit,
      lab: lv.step < 864e5 ? labels.lab : fD,
      full: fD,
    },
    stack: {
      columns: stack.columns.map((t, i) => ({
        tip: `${fD(t)} · ${eur(stack.totals[i])} new MRR`,
        heights: [...PAID_OFFERS].reverse().map((o) => ({
          offer: o.key,
          swatch: o.swatch,
          height: (stack.series[PAID_OFFERS.indexOf(o)][i] / stack.max) * 100,
        })),
      })),
    },
    movement: movementRows(offers, days),
    offerRows: BILLING_OFFERS.map((o) => ({
      offer: o,
      mrr: mrrOf(o, 0),
      share: (mrrOf(o, 0) / allMrr) * 100,
      change: Math.round(o.growth * (days / 30) * 100 * 10) / 10,
    })),
    events: SALES_EVENTS.filter((e) => !offer || e.offer === offer),
  }
}
