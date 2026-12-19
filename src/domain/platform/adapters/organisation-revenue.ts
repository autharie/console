import type { Schemas } from '@/api/api.client'
import { eur } from '../billing-view'

export type RevenueTone = 'neutral' | 'ok' | 'wa' | 'er'

export type RevenueTotal = { label: string; value: string; tone: 'neutral' | 'er' }

export type StatementRow = {
  period: string
  amount: string
  statusLabel: string
  tone: RevenueTone
  invoiceUrl: string | null
}

export type SubscriptionRow = {
  key: string
  deploymentId: string
  deploymentName: string | null
  deletedId: string | null
  offer: string
  price: string
  start: string
  end: string
  endReason: string | null
  neverRan: boolean
}

export type OrganisationRevenueView = {
  mrr: string
  arr: string
  payingSince: string
  totals: RevenueTotal[]
  statements: StatementRow[]
  subscriptions: SubscriptionRow[]
}

const STATUS: Record<Schemas.StatementStatus, { label: string; tone: RevenueTone }> = {
  zero: { label: 'No charge', tone: 'neutral' },
  held: { label: 'Held', tone: 'wa' },
  draft: { label: 'Draft', tone: 'neutral' },
  sent: { label: 'Sent', tone: 'wa' },
  paid: { label: 'Paid', tone: 'ok' },
  payment_failed: { label: 'Payment failed', tone: 'er' },
  uncollectible: { label: 'Uncollectible', tone: 'er' },
}

const END_REASON: Record<Schemas.EndReason, string> = {
  deletion: 'Deleted',
  tier_change: 'Changed offer',
  build_failure: 'Build failed',
  suspension: 'Suspended',
}

const DAY = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

const MONTH = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

const PERIOD = /^(\d{4})-(\d{2})$/
const SHORT_ID_LENGTH = 8

export const dayLabel = (iso: string): string => {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '—' : DAY.format(date)
}

export const periodLabel = (period: string): string => {
  const match = PERIOD.exec(period)
  if (!match) return period
  const month = Number(match[2])
  if (month < 1 || month > 12) return period
  return MONTH.format(new Date(Date.UTC(Number(match[1]), month - 1, 1)))
}

const statementRow = (s: Schemas.OrganisationStatement): StatementRow => ({
  period: periodLabel(s.period),
  amount: eur(s.total_minor),
  statusLabel: STATUS[s.status].label,
  tone: STATUS[s.status].tone,
  invoiceUrl: s.hosted_invoice_url ?? null,
})

const subscriptionRow = (s: Schemas.OrganisationSubscription): SubscriptionRow => {
  const name = s.deployment_name ?? null
  const reason = s.end_reason ?? null
  return {
    key: `${s.deployment_id}:${s.starts_at}`,
    deploymentId: s.deployment_id,
    deploymentName: name,
    deletedId: name === null ? s.deployment_id.slice(0, SHORT_ID_LENGTH) : null,
    offer: s.tier_name,
    price: eur(s.monthly_price_minor),
    start: dayLabel(s.starts_at),
    end: s.ends_at ? dayLabel(s.ends_at) : 'Running',
    endReason: reason ? END_REASON[reason] : null,
    neverRan: !s.ran,
  }
}

export function toOrganisationRevenueView(r: Schemas.OrganisationRevenue): OrganisationRevenueView {
  return {
    mrr: eur(r.mrr_minor),
    arr: eur(r.arr_minor),
    payingSince: r.paying_since ? `Paying since ${dayLabel(r.paying_since)}` : 'Never paid',
    totals: [
      { label: 'Collected', value: eur(r.collected_minor), tone: 'neutral' },
      { label: 'Unpaid', value: eur(r.unpaid_minor), tone: r.unpaid_minor > 0 ? 'er' : 'neutral' },
      { label: 'Pending', value: eur(r.pending_minor), tone: 'neutral' },
    ],
    statements: r.statements.map(statementRow),
    subscriptions: r.subscriptions.map(subscriptionRow),
  }
}
