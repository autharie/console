import type { Schemas } from '@/api/api.client'

export type CadenceValue = Schemas.BillingCadence

export const CADENCE_OPTIONS: ReadonlyArray<{ value: CadenceValue; label: string }> = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'hourly', label: 'Hourly' },
]

export const cadenceLabel = (cadence: CadenceValue) =>
  CADENCE_OPTIONS.find((option) => option.value === cadence)?.label ?? cadence

const MEANING: Record<CadenceValue, string> = {
  monthly:
    'The first month is prorated from the opening, then a started month is due in full: a deleted deployment still owes the rest of the month.',
  hourly: 'Each deployment is billed to the second it ran.',
}

export const cadenceMeaning = (cadence: CadenceValue) => MEANING[cadence]

const MONTH = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })

export const firstDayOf = (period: string) => {
  const date = new Date(`${period}-01T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? period : `1 ${MONTH.format(date)}`
}
