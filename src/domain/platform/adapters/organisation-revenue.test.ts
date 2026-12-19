import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'
import { toOrganisationRevenueView } from './organisation-revenue'

const base: Schemas.OrganisationRevenue = {
  organisation_id: 'o1',
  as_of: '2026-12-19T10:00:00Z',
  mrr_minor: 5000,
  arr_minor: 60000,
  paying_since: '2026-03-02T08:00:00Z',
  collected_minor: 15000,
  unpaid_minor: 0,
  pending_minor: 2500,
  statements: [],
  subscriptions: [],
}

const statement = (
  status: Schemas.StatementStatus,
  extra: Partial<Schemas.OrganisationStatement> = {}
): Schemas.OrganisationStatement => ({
  period: '2026-12',
  status,
  total_minor: 1999,
  hosted_invoice_url: null,
  updated_at: '2026-12-01T00:00:00Z',
  ...extra,
})

const subscription = (
  extra: Partial<Schemas.OrganisationSubscription> = {}
): Schemas.OrganisationSubscription => ({
  deployment_id: '0190abcd-1234-7000-8000-000000000000',
  deployment_name: 'prod',
  tier_code: 'pro',
  tier_name: 'Pro',
  monthly_price_minor: 5000,
  starts_at: '2026-03-02T08:00:00Z',
  ends_at: null,
  end_reason: null,
  ran: true,
  ...extra,
})

describe('toOrganisationRevenueView', () => {
  it('formats the headline figures and the paying since date', () => {
    const v = toOrganisationRevenueView(base)
    expect(v.mrr).toBe('€50')
    expect(v.arr).toBe('€600')
    expect(v.payingSince).toBe('Paying since Mar 2, 2026')
    expect(toOrganisationRevenueView({ ...base, paying_since: null }).payingSince).toBe(
      'Never paid'
    )
  })

  it('tones the unpaid total only when above zero', () => {
    expect(toOrganisationRevenueView(base).totals.map((t) => t.tone)).toEqual([
      'neutral',
      'neutral',
      'neutral',
    ])
    const v = toOrganisationRevenueView({ ...base, unpaid_minor: 1200 })
    expect(v.totals.map((t) => [t.label, t.value, t.tone])).toEqual([
      ['Collected', '€150', 'neutral'],
      ['Unpaid', '€12', 'er'],
      ['Pending', '€25', 'neutral'],
    ])
  })

  it('labels every statement status and formats the period', () => {
    const statuses: Schemas.StatementStatus[] = [
      'zero',
      'held',
      'draft',
      'sent',
      'paid',
      'payment_failed',
      'uncollectible',
    ]
    const v = toOrganisationRevenueView({ ...base, statements: statuses.map((s) => statement(s)) })
    expect(v.statements.map((s) => s.statusLabel)).toEqual([
      'No charge',
      'Held',
      'Draft',
      'Sent',
      'Paid',
      'Payment failed',
      'Uncollectible',
    ])
    expect(v.statements.map((s) => s.tone)).toEqual([
      'neutral',
      'wa',
      'neutral',
      'wa',
      'ok',
      'er',
      'er',
    ])
    expect(v.statements[0].period).toBe('Dec 2026')
    expect(v.statements[0].amount).toBe('€19.99')
  })

  it('keeps the invoice link only when present', () => {
    const v = toOrganisationRevenueView({
      ...base,
      statements: [
        statement('paid', { hosted_invoice_url: 'https://invoice.example/1' }),
        statement('paid'),
      ],
    })
    expect(v.statements.map((s) => s.invoiceUrl)).toEqual(['https://invoice.example/1', null])
  })

  it('falls back to the raw period when it is malformed', () => {
    const v = toOrganisationRevenueView({
      ...base,
      statements: [statement('paid', { period: 'x' })],
    })
    expect(v.statements[0].period).toBe('x')
  })

  it('links a live deployment and marks a deleted one', () => {
    const v = toOrganisationRevenueView({
      ...base,
      subscriptions: [subscription(), subscription({ deployment_name: null })],
    })
    expect(v.subscriptions[0]).toMatchObject({
      deploymentId: '0190abcd-1234-7000-8000-000000000000',
      deploymentName: 'prod',
      deletedId: null,
    })
    expect(v.subscriptions[1]).toMatchObject({ deploymentName: null, deletedId: '0190abcd' })
  })

  it('labels the end reasons and the running state', () => {
    const reasons: Array<Schemas.EndReason | null> = [
      null,
      'deletion',
      'tier_change',
      'build_failure',
      'suspension',
    ]
    const v = toOrganisationRevenueView({
      ...base,
      subscriptions: reasons.map((end_reason) =>
        subscription({ end_reason, ends_at: end_reason ? '2026-06-10T00:00:00Z' : null })
      ),
    })
    expect(v.subscriptions.map((s) => s.endReason)).toEqual([
      null,
      'Deleted',
      'Changed offer',
      'Build failed',
      'Suspended',
    ])
    expect(v.subscriptions[0].end).toBe('Running')
    expect(v.subscriptions[1].end).toBe('Jun 10, 2026')
    expect(v.subscriptions[0].start).toBe('Mar 2, 2026')
  })

  it('flags a subscription that never ran', () => {
    const v = toOrganisationRevenueView({
      ...base,
      subscriptions: [subscription({ ran: false })],
    })
    expect(v.subscriptions[0].neverRan).toBe(true)
    expect(v.subscriptions[0].price).toBe('€50')
    expect(v.subscriptions[0].offer).toBe('Pro')
  })
})
