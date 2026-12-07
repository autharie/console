import type { BillingUnit } from '../types'

export const UNIT_OPTIONS: ReadonlyArray<{ value: BillingUnit; label: string }> = [
  { value: 'per_deployment_hour', label: 'Per hour' },
  { value: 'per_deployment_day', label: 'Per day' },
  { value: 'per_deployment_week', label: 'Per week' },
  { value: 'per_deployment_month', label: 'Per month' },
]

export const unitLabel = (unit: BillingUnit) =>
  UNIT_OPTIONS.find((option) => option.value === unit)?.label ?? unit

const MAX_WHOLE_DIGITS = 9

const grouped = (value: number, fraction: number) =>
  value.toLocaleString('en-US', { minimumFractionDigits: fraction, maximumFractionDigits: 2 })

export const formatEuros = (minor: number) => `€${grouped(minor / 100, minor % 100 === 0 ? 0 : 2)}`

/** What the customer pays each month, always shown tax included. */
export const priceLine = (priceIncludingTaxMinor: number) =>
  priceIncludingTaxMinor === 0 ? 'Free' : `${formatEuros(priceIncludingTaxMinor)} TTC / month`

export const euroInput = (minor: number) =>
  `${Math.floor(minor / 100)}.${String(minor % 100).padStart(2, '0')}`

const EUROS = /^(\d+)(?:[.,](\d{1,2}))?$/

export function parseEuros(input: string): number | null {
  const match = EUROS.exec(input.trim())
  if (!match) return null
  const whole = match[1] ?? ''
  if (whole.length > MAX_WHOLE_DIGITS) return null
  const cents = (match[2] ?? '').padEnd(2, '0')
  return Number(whole) * 100 + Number(cents)
}

/** The price with the VAT added, rounded to the cent like the API does. */
export const withVat = (minor: number, vatRateBp: number) =>
  Math.round((minor * (10_000 + vatRateBp)) / 10_000)

export const percentInput = (basisPoints: number) => String(basisPoints / 100).replace(/\.0+$/, '')

const PERCENT = /^(\d{1,3})(?:[.,](\d{1,2}))?$/

/** A percentage such as 20 or 5.5 as basis points, or null when it is not one. */
export function parsePercent(input: string): number | null {
  const match = PERCENT.exec(input.trim())
  if (!match) return null
  const basisPoints = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
  return basisPoints <= 10_000 ? basisPoints : null
}

export const vatLine = (priceMinor: number, vatRateBp: number) =>
  `${formatEuros(priceMinor)} HT + ${percentInput(vatRateBp)} % VAT`
