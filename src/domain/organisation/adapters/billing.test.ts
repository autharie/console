import { describe, expect, it } from 'vitest'

import {
  cardExpiry,
  cardInfo,
  cardLabel,
  offerLabel,
  statementStatus,
  toBilling,
  toBillingSummary,
  toDeploymentsBilling,
  toInvoices,
} from './billing'
import { formatMoney, formatMoneyShort, formatPeriod } from './format'

const card = { brand: 'visa', exp_month: 8, exp_year: 2028, last4: '4242' }

describe('billing formatting', () => {
  it('formats money from minor units', () => {
    expect(formatMoney(4900)).toBe('€49.00')
    expect(formatMoney(0)).toBe('€0.00')
    expect(formatMoneyShort(39000)).toBe('€390')
    expect(formatMoneyShort(1250)).toBe('€12.50')
  })

  it('formats a period as a month', () => {
    expect(formatPeriod('2026-11')).toBe('November 2026')
    expect(formatPeriod('garbage')).toBe('garbage')
  })

  it('describes the card and handles a missing account or card', () => {
    expect(cardLabel(card)).toBe('Visa •••• 4242')
    expect(cardExpiry(card)).toBe('08 / 2028')
    expect(cardLabel(null)).toBe('No card')
    expect(cardInfo(card)).toEqual({ brand: 'visa', last4: '4242', expiry: '08 / 2028' })
    expect(cardInfo(null)).toBeNull()
    expect(toBilling(null, 'Free')).toMatchObject({
      cadence: 'monthly',
      card: 'No card',
      cardExpiry: '—',
      email: '—',
      hasAccount: false,
      paymentMethod: 'missing',
    })
    const account = {
      address: { city: 'Paris', country: 'FR', line1: 'x', postal_code: '75002' },
      card,
      complete: true,
      email: 'compta@acme.fr',
      name: 'Acme',
      payment_method: 'valid' as const,
      cadence: 'hourly' as const,
    }
    expect(toBilling(account, 'Business')).toMatchObject({
      plan: 'Business',
      cadence: 'hourly',
      email: 'compta@acme.fr',
      hasAccount: true,
      paymentMethod: 'valid',
    })
  })

  it('labels statement statuses', () => {
    expect(statementStatus('paid')).toEqual({ tone: 'ok', label: 'Paid' })
    expect(statementStatus('payment_failed').tone).toBe('er')
  })

  it('sorts invoices newest first with amount, status and link', () => {
    const rows = toInvoices([
      { period: '2026-09', status: 'paid', total: 0 },
      {
        period: '2026-11',
        status: 'sent',
        total: 4900,
        hosted_invoice_url: 'https://x.example.com/i',
      },
    ])
    expect(rows.map((r) => r.period)).toEqual(['November 2026', 'September 2026'])
    expect(rows[0]).toMatchObject({
      amount: '€49.00',
      url: 'https://x.example.com/i',
      number: '2026-11',
    })
    expect(rows[1].url).toBeNull()
  })

  it('drops an invoice link that is not a safe https url', () => {
    const row = (url: string) =>
      toInvoices([{ period: '2026-11', status: 'sent', total: 1, hosted_invoice_url: url }])[0]
    expect(row('javascript:alert(1)').url).toBeNull()
    expect(row('http://x.example.com').url).toBeNull()
    expect(row('https://u:p@x.example.com').url).toBeNull()
  })

  it('summarises the running statement', () => {
    const line = {
      amount: 100,
      covered_seconds: 1,
      deployment_id: 'd',
      ends_at: '',
      starts_at: '',
      monthly_price: 4900,
      tier: 't',
    }
    expect(
      toBillingSummary('2026-12', {
        period: '2026-12',
        status: 'estimate',
        total: 200,
        lines: [line, line],
      })
    ).toEqual({ title: 'December 2026', total: '€2', deployments: 2 })
    expect(toBillingSummary('2026-12', null)).toMatchObject({ total: '€0', deployments: 0 })
  })

  it('names an offer from its code', () => {
    expect(offerLabel('pro')).toBe('Pro')
    expect(offerLabel('legacy-standard')).toBe('Standard')
  })

  it('lists the deployments with an open subscription and what they cost per month', () => {
    const subscription = (tier: string, price: number, ends?: string) => ({
      features: [],
      monthly_price: price,
      offer: 'standard' as const,
      starts_at: '2026-12-07T08:39:00Z',
      ends_at: ends ?? null,
      tier,
    })
    const deployments = [
      { id: 'a', name: 'paid-test' },
      { id: 'b', name: 'scaling' },
      { id: 'c', name: 'ended' },
      { id: 'd', name: 'free' },
      { id: 'e', name: 'none' },
    ]
    const subscriptions = new Map([
      ['a', subscription('pro', 1000)],
      ['b', subscription('scale', 49900)],
      ['c', subscription('pro', 1000, '2026-12-08T00:00:00Z')],
      ['d', subscription('legacy-free', 0)],
      ['e', null],
    ])

    const result = toDeploymentsBilling(deployments, subscriptions)

    expect(result.rows.map((row) => [row.name, row.offer, row.price])).toEqual([
      ['paid-test', 'Pro', '€10 TTC / month'],
      ['scaling', 'Scale', '€499 TTC / month'],
      ['free', 'Free', 'Free'],
    ])
    expect(result.total).toBe('€509 TTC / month')
    expect(result.monthly).toBe('€509')
    expect(toDeploymentsBilling([], new Map())).toEqual({ rows: [], total: 'Free', monthly: '€0' })
  })
})
