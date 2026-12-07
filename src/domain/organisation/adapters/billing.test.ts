import { describe, expect, it } from 'vitest'

import {
  cardExpiry,
  cardInfo,
  cardLabel,
  priceLabel,
  statementStatus,
  toBilling,
  toBillingSummary,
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
    }
    expect(toBilling(account, 'Business')).toMatchObject({
      plan: 'Business',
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
    ).toEqual({ title: 'December 2026', total: '€2', deployments: 2, monthly: '€98' })
    expect(toBillingSummary('2026-12', null)).toMatchObject({ total: '€0', deployments: 0 })
  })

  it('words the price row by plan', () => {
    expect(priceLabel('Free')).toBe('Free')
    expect(priceLabel('Starter')).toContain('per deployment')
  })
})
