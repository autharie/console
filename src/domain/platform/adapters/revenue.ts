export const REVENUE_DAYS = [30, 90, 365] as const

export type RevenueDays = (typeof REVENUE_DAYS)[number]

export type RevenueOffer = {
  tierCode: string
  name: string
  offer: string
  monthlyPriceMinor: number
  subscriptions: number
  customers: number
  mrrMinor: number
}

export type RevenuePoint = { date: string; mrrMinor: number; customers: number }

export type RevenueMovement = {
  newMinor: number
  expansionMinor: number
  contractionMinor: number
  churnMinor: number
}

export type RevenueEventKind = 'new' | 'changed' | 'ended' | 'payment_failed'

export type RevenueEvent = {
  kind: RevenueEventKind
  organisationId: string
  organisationName: string
  tierCode: string | null
  tierName: string | null
  amountMinor: number
  at: string
}

export type Revenue = {
  asOf: string
  days: number
  mrrMinor: number
  arrMinor: number
  customers: number
  arpaMinor: number
  previous: { mrrMinor: number; customers: number }
  offers: RevenueOffer[]
  series: RevenuePoint[]
  movement: RevenueMovement
  events: RevenueEvent[]
}

const EVENT_KINDS: ReadonlyArray<RevenueEventKind> = ['new', 'changed', 'ended', 'payment_failed']

const fail = (field: string): never => {
  throw new Error(`Malformed revenue response: ${field}`)
}

const record = (value: unknown, field: string): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : fail(field)

const int = (value: unknown, field: string): number =>
  typeof value === 'number' && Number.isInteger(value) ? value : fail(field)

const text = (value: unknown, field: string): string =>
  typeof value === 'string' ? value : fail(field)

const nullableText = (value: unknown, field: string): string | null =>
  value === null || value === undefined ? null : text(value, field)

const list = (value: unknown, field: string): unknown[] =>
  Array.isArray(value) ? value : fail(field)

const offerOf = (raw: unknown): RevenueOffer => {
  const o = record(raw, 'offers[]')
  return {
    tierCode: text(o.tier_code, 'offers.tier_code'),
    name: text(o.name, 'offers.name'),
    offer: text(o.offer, 'offers.offer'),
    monthlyPriceMinor: int(o.monthly_price_minor, 'offers.monthly_price_minor'),
    subscriptions: int(o.subscriptions, 'offers.subscriptions'),
    customers: int(o.customers, 'offers.customers'),
    mrrMinor: int(o.mrr_minor, 'offers.mrr_minor'),
  }
}

const pointOf = (raw: unknown): RevenuePoint => {
  const p = record(raw, 'series[]')
  return {
    date: text(p.date, 'series.date'),
    mrrMinor: int(p.mrr_minor, 'series.mrr_minor'),
    customers: int(p.customers, 'series.customers'),
  }
}

const eventOf = (raw: unknown): RevenueEvent => {
  const e = record(raw, 'events[]')
  const kind = EVENT_KINDS.find((k) => k === e.kind)
  return {
    kind: kind ?? fail('events.kind'),
    organisationId: text(e.organisation_id, 'events.organisation_id'),
    organisationName: text(e.organisation_name, 'events.organisation_name'),
    tierCode: nullableText(e.tier_code, 'events.tier_code'),
    tierName: nullableText(e.tier_name, 'events.tier_name'),
    amountMinor: int(e.amount_minor, 'events.amount_minor'),
    at: text(e.at, 'events.at'),
  }
}

export function parseRevenue(body: unknown): Revenue {
  const data = record(record(body, 'body').data, 'data')
  const previous = record(data.previous, 'previous')
  const movement = record(data.movement, 'movement')
  return {
    asOf: text(data.as_of, 'as_of'),
    days: int(data.days, 'days'),
    mrrMinor: int(data.mrr_minor, 'mrr_minor'),
    arrMinor: int(data.arr_minor, 'arr_minor'),
    customers: int(data.customers, 'customers'),
    arpaMinor: int(data.arpa_minor, 'arpa_minor'),
    previous: {
      mrrMinor: int(previous.mrr_minor, 'previous.mrr_minor'),
      customers: int(previous.customers, 'previous.customers'),
    },
    offers: list(data.offers, 'offers').map(offerOf),
    series: list(data.series, 'series').map(pointOf),
    movement: {
      newMinor: int(movement.new_minor, 'movement.new_minor'),
      expansionMinor: int(movement.expansion_minor, 'movement.expansion_minor'),
      contractionMinor: int(movement.contraction_minor, 'movement.contraction_minor'),
      churnMinor: int(movement.churn_minor, 'movement.churn_minor'),
    },
    events: list(data.events, 'events').map(eventOf),
  }
}
