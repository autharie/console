import type { BillingOffer, OfferKey, SalesEvent } from '../types'

export const BILLING_OFFERS: BillingOffer[] = [
  { key: 'sandbox', name: 'Sandbox', price: 0, customers: 640, growth: 0, swatch: 'bg-secondary' },
  {
    key: 'starter',
    name: 'Starter',
    price: 49,
    customers: 212,
    growth: 0.04,
    swatch: 'bg-brand/50',
  },
  {
    key: 'business',
    name: 'Business',
    price: 390,
    customers: 64,
    growth: 0.06,
    swatch: 'bg-brand',
  },
  {
    key: 'enterprise',
    name: 'Enterprise',
    price: 2800,
    customers: 9,
    growth: 0.03,
    swatch: 'bg-[#1f9d8b]',
  },
]

export const PAID_OFFERS = BILLING_OFFERS.filter((o) => o.key !== 'sandbox')

export const OFFER_KEYS: ReadonlyArray<OfferKey> = PAID_OFFERS.map((o) => o.key)

const event = (
  id: string,
  offer: OfferKey,
  customer: string,
  text: string,
  amount: string,
  date: string
): SalesEvent => ({ id, offer, customer, text, amount, date })

export const SALES_EVENTS: SalesEvent[] = [
  event(
    'b1f4c8a0-2d7e-4a39-8c56-9e0d3a7b1f01',
    'business',
    'Mutuelle Horizon',
    'upgraded Starter → Business',
    '+€341',
    'Dec 1'
  ),
  event(
    'b1f4c8a0-2d7e-4a39-8c56-9e0d3a7b1f02',
    'enterprise',
    'Hôpital Nord',
    'signed an Enterprise contract',
    '+€3,200',
    'Nov 29'
  ),
  event(
    'b1f4c8a0-2d7e-4a39-8c56-9e0d3a7b1f03',
    'starter',
    'Cabinet Dupont',
    'subscribed to Starter',
    '+€49',
    'Nov 28'
  ),
  event(
    'b1f4c8a0-2d7e-4a39-8c56-9e0d3a7b1f04',
    'starter',
    'Pharmalib',
    'payment failed, retry in 2 days',
    '€49',
    'Nov 27'
  ),
  event(
    'b1f4c8a0-2d7e-4a39-8c56-9e0d3a7b1f05',
    'business',
    'Acme Santé',
    'pilot converted to Business',
    '+€390',
    'Nov 25'
  ),
  event(
    'b1f4c8a0-2d7e-4a39-8c56-9e0d3a7b1f06',
    'starter',
    'Old Labs',
    'cancelled Starter',
    '−€49',
    'Nov 22'
  ),
  event(
    'b1f4c8a0-2d7e-4a39-8c56-9e0d3a7b1f07',
    'enterprise',
    'Clinique Sud',
    'added a data plane',
    '+€600',
    'Nov 20'
  ),
  event(
    'b1f4c8a0-2d7e-4a39-8c56-9e0d3a7b1f08',
    'business',
    'Kiné Connect',
    'downgraded Business → Starter',
    '−€341',
    'Nov 18'
  ),
]
