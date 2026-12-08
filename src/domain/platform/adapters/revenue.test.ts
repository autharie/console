import { describe, expect, it } from 'vitest'

import { parseRevenue } from './revenue'

const body = {
  data: {
    as_of: '2026-12-08T10:00:00Z',
    days: 30,
    mrr_minor: 10000,
    arr_minor: 120000,
    customers: 2,
    arpa_minor: 5000,
    previous: { mrr_minor: 8000, customers: 1 },
    offers: [
      {
        tier_code: 'pro',
        name: 'Pro',
        offer: 'pro',
        monthly_price_minor: 5000,
        subscriptions: 2,
        customers: 2,
        mrr_minor: 10000,
      },
    ],
    series: [{ date: '2026-12-08', mrr_minor: 10000, customers: 2 }],
    movement: { new_minor: 1, expansion_minor: 2, contraction_minor: 3, churn_minor: 4 },
    events: [
      {
        kind: 'payment_failed',
        organisation_id: 'o1',
        organisation_name: '',
        tier_code: null,
        tier_name: null,
        amount_minor: -500,
        at: '2026-12-07T10:00:00Z',
      },
    ],
  },
}

describe('parseRevenue', () => {
  it('maps the snake_case body to camelCase', () => {
    const r = parseRevenue(body)
    expect(r.mrrMinor).toBe(10000)
    expect(r.previous).toEqual({ mrrMinor: 8000, customers: 1 })
    expect(r.offers[0].tierCode).toBe('pro')
    expect(r.series[0].date).toBe('2026-12-08')
    expect(r.movement.churnMinor).toBe(4)
    expect(r.events[0]).toMatchObject({ kind: 'payment_failed', tierName: null, amountMinor: -500 })
  })

  it('rejects a malformed body', () => {
    expect(() => parseRevenue(null)).toThrow()
    expect(() => parseRevenue({ data: { ...body.data, mrr_minor: '10' } })).toThrow()
    expect(() => parseRevenue({ data: { ...body.data, series: 3 } })).toThrow()
    expect(() =>
      parseRevenue({ data: { ...body.data, events: [{ ...body.data.events[0], kind: 'x' }] } })
    ).toThrow()
  })
})
