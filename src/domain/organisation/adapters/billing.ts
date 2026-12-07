import type { Schemas } from '@/api/api.client'
import { safeExternalUrl } from '@/lib/safe-url'

import type {
  Billing,
  BillingSummary,
  CardInfo,
  DeploymentsBilling,
  Invoice,
  StatusTone,
} from '../types'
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

export const offerLabel = (tier: string) => capitalise(tier.replace(/^legacy-/, ''))

const monthlyPrice = (minor: number) =>
  minor === 0 ? 'Free' : `${formatMoneyShort(minor)} / month`

const sinceLabel = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

type NamedDeployment = { id: string; name: string }

/** The deployments that hold an open subscription, with what each costs per month. */
export const toDeploymentsBilling = (
  deployments: ReadonlyArray<NamedDeployment>,
  subscriptions: ReadonlyMap<string, Schemas.SubscriptionResponse | null>
): DeploymentsBilling => {
  const rows = deployments.flatMap((deployment) => {
    const subscription = subscriptions.get(deployment.id)
    if (!subscription || subscription.ends_at) return []
    return [
      {
        minor: subscription.monthly_price,
        row: {
          id: deployment.id,
          name: deployment.name,
          offer: offerLabel(subscription.tier),
          price: monthlyPrice(subscription.monthly_price),
          since: sinceLabel(subscription.starts_at),
        },
      },
    ]
  })

  return {
    rows: rows.map((entry) => entry.row),
    total: monthlyPrice(rows.reduce((sum, entry) => sum + entry.minor, 0)),
  }
}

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
