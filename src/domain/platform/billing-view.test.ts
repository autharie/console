import { describe, expect, it } from 'vitest'

import type { Revenue, RevenueEvent } from './adapters/revenue'
import {
  arpaOf,
  deltaOf,
  eur,
  eventRows,
  eventText,
  isEmptyRevenue,
  movementNet,
  movementRows,
  seriesPoints,
  signedEur,
  tilesOf,
} from './billing-view'

const event = (patch: Partial<RevenueEvent>): RevenueEvent => ({
  kind: 'new',
  organisationId: 'o',
  organisationName: 'Acme',
  tierCode: 'pro',
  tierName: 'Pro',
  amountMinor: 4900,
  at: '2026-12-07T10:05:00Z',
  ...patch,
})

const revenue = (patch: Partial<Revenue>): Revenue => ({
  asOf: '2026-12-08T10:00:00Z',
  days: 30,
  mrrMinor: 0,
  arrMinor: 0,
  customers: 0,
  arpaMinor: 0,
  previous: { mrrMinor: 0, customers: 0 },
  offers: [],
  series: [],
  movement: { newMinor: 0, expansionMinor: 0, contractionMinor: 0, churnMinor: 0 },
  events: [],
  ...patch,
})

describe('eur and signedEur', () => {
  it('formats cents as euros and shows the sign', () => {
    expect(eur(120000)).toBe('€1,200')
    expect(eur(4950)).toBe('€49.50')
    expect(signedEur(4900)).toBe('+€49')
    expect(signedEur(-4900)).toBe('−€49')
    expect(signedEur(0)).toBe('€0')
  })
})

describe('arpaOf', () => {
  it('rounds down and is 0 without customer', () => {
    expect(arpaOf(10001, 3)).toBe(3333)
    expect(arpaOf(5000, 0)).toBe(0)
  })
})

describe('deltaOf', () => {
  it('computes the change against previous', () => {
    expect(deltaOf(150, 100)).toEqual({ text: '+50%', tone: 'ok' })
    expect(deltaOf(50, 100)).toEqual({ text: '−50%', tone: 'er' })
    expect(deltaOf(100, 100)).toEqual({ text: '0%', tone: 'neutral' })
  })

  it('handles a zero previous', () => {
    expect(deltaOf(100, 0)).toEqual({ text: 'new', tone: 'ok' })
    expect(deltaOf(0, 0)).toEqual({ text: '0%', tone: 'neutral' })
  })
})

describe('tilesOf', () => {
  it('derives ARR and ARPA change from previous mrr and customers', () => {
    const t = tilesOf(
      revenue({
        mrrMinor: 20000,
        arrMinor: 240000,
        customers: 2,
        arpaMinor: 10000,
        previous: { mrrMinor: 10000, customers: 1 },
      })
    )
    expect(t.mrr.delta.text).toBe('+100%')
    expect(t.arr.delta.text).toBe('+100%')
    expect(t.arpa.delta).toEqual({ text: '0%', tone: 'neutral' })
    expect(t.customers.delta.text).toBe('+100%')
    expect(t.arr.value).toBe('€2,400')
  })
})

describe('movementNet', () => {
  it('adds new and expansion, subtracts contraction and churn', () => {
    expect(
      movementNet({ newMinor: 1000, expansionMinor: 500, contractionMinor: 200, churnMinor: 300 })
    ).toBe(1000)
  })

  it('shows a negative net as a negative row', () => {
    const rows = movementRows({
      newMinor: 0,
      expansionMinor: 0,
      contractionMinor: 100,
      churnMinor: 400,
    })
    expect(rows[4]).toMatchObject({ label: 'Net new MRR', minor: 500, sign: -1 })
    expect(rows[3]).toMatchObject({ label: 'Churn', minor: 400, sign: -1 })
  })
})

describe('eventText', () => {
  it('words each kind', () => {
    expect(eventText(event({ kind: 'new' }))).toBe('subscribed to Pro')
    expect(eventText(event({ kind: 'changed' }))).toBe('changed to Pro')
    expect(eventText(event({ kind: 'ended' }))).toBe('stopped Pro')
    expect(eventText(event({ kind: 'payment_failed', tierName: null, tierCode: null }))).toBe(
      'payment failed'
    )
  })
})

describe('eventRows', () => {
  it('formats amount, date and a missing organisation', () => {
    const [row] = eventRows([event({ kind: 'ended', amountMinor: -4900, organisationName: '' })])
    expect(row.amount).toBe('−€49')
    expect(row.tone).toBe('er')
    expect(row.date).toBe('Dec 7 10:05')
    expect(row.customer).toBe('Deleted organisation')
  })
})

describe('seriesPoints', () => {
  it('turns cents into euros on UTC days', () => {
    const [p] = seriesPoints([{ date: '2026-12-08', mrrMinor: 4950, customers: 1 }])
    expect(p.v).toBe(49.5)
    expect(p.t.toISOString()).toBe('2026-12-08T00:00:00.000Z')
  })
})

describe('isEmptyRevenue', () => {
  it('is empty only with no mrr and no event', () => {
    expect(isEmptyRevenue(revenue({}))).toBe(true)
    expect(isEmptyRevenue(revenue({ mrrMinor: 1 }))).toBe(false)
    expect(isEmptyRevenue(revenue({ events: [event({})] }))).toBe(false)
  })
})
