import type { Schemas } from '@/api/api.client'
import { safeExternalUrl } from '@/lib/safe-url'

import type { Billing, BillingSummary, CardInfo, Invoice, StatusTone } from '../types'
import { formatMoney, formatMoneyShort, formatPeriod } from './format'

export const NO_CARD = 'No card'

const MISSING = '—'

const capitalise = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)

export const cardLabel = (card: Schemas.CardResponse | null | undefined) =>
  card ? `${capitalise(card.brand)} •••• ${card.last4}` : NO_CARD

export const cardExpiry = (card: Schemas.CardResponse | null | undefined) =>
  card ? `${String(card.exp_month).padStart(2, '0')} / ${card.exp_year}` : MISSING

export const cardInfo = (card: Schemas.CardResponse | null | undefined): CardInfo | null =>
  card ? { brand: card.brand, last4: card.last4, expiry: cardExpiry(card) } : null

export const toBilling = (
  account: Schemas.BillingAccountResponse | null,
  plan: string
): Billing => ({
  plan,
  card: cardLabel(account?.card),
  cardExpiry: cardExpiry(account?.card),
  cardInfo: cardInfo(account?.card),
  email: account?.email ?? MISSING,
  hasAccount: account !== null,
  paymentMethod: account?.payment_method ?? 'missing',
})

export const priceLabel = (plan: string) =>
  plan === 'Free' ? 'Free' : 'Billed per deployment, see the invoices below'

type StatementStatus = Schemas.StatementViewStatus

const STATUS: Record<StatementStatus, { tone: StatusTone; label: string }> = {
  estimate: { tone: 'in', label: 'Estimate' },
  zero: { tone: 'ok', label: 'No charge' },
  held: { tone: 'wa', label: 'On hold' },
  draft: { tone: 'in', label: 'Draft' },
  sent: { tone: 'in', label: 'Sent' },
  paid: { tone: 'ok', label: 'Paid' },
  payment_failed: { tone: 'er', label: 'Payment failed' },
  uncollectible: { tone: 'er', label: 'Uncollectible' },
}

export const statementStatus = (status: StatementStatus) => STATUS[status]

export const toInvoice = (dto: Schemas.StatementSummary): Invoice => ({
  period: formatPeriod(dto.period),
  number: dto.period,
  amount: formatMoney(dto.total),
  status: STATUS[dto.status],
  url: safeExternalUrl(dto.hosted_invoice_url),
})

export const toInvoices = (dtos: ReadonlyArray<Schemas.StatementSummary>): Invoice[] =>
  [...dtos].sort((a, b) => b.period.localeCompare(a.period)).map(toInvoice)

export const toBillingSummary = (
  period: string,
  statement: Schemas.StatementResponse | null | undefined
): BillingSummary => {
  const lines = statement?.lines ?? []
  const run = lines.reduce((sum, line) => sum + line.monthly_price, 0)
  return {
    title: formatPeriod(period),
    total: formatMoneyShort(statement?.total ?? 0),
    deployments: lines.length,
    monthly: formatMoneyShort(run),
  }
}
