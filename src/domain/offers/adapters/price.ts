export const UNIT_LABEL = 'per deployment, per month'

const MAX_WHOLE_DIGITS = 9

const grouped = (value: number, fraction: number) =>
  value.toLocaleString('en-US', { minimumFractionDigits: fraction, maximumFractionDigits: 2 })

export const formatEuros = (minor: number) => `€${grouped(minor / 100, minor % 100 === 0 ? 0 : 2)}`

export const priceLine = (minor: number) =>
  minor === 0 ? 'Free' : `${formatEuros(minor)} / deployment / month`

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
