import type { BillingUnit, PriceBasis } from '../types'

export const UNIT_OPTIONS: ReadonlyArray<{ value: BillingUnit; label: string }> = [
  { value: 'per_deployment_hour', label: 'Per hour' },
  { value: 'per_deployment_day', label: 'Per day' },
  { value: 'per_deployment_week', label: 'Per week' },
  { value: 'per_deployment_month', label: 'Per month' },
]

export const unitLabel = (unit: BillingUnit) =>
  UNIT_OPTIONS.find((option) => option.value === unit)?.label ?? unit

export const BASIS_LABEL: Record<PriceBasis, string> = {
  including_tax: 'Including tax (TTC)',
  excluding_tax: 'Excluding tax (HT)',
}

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
