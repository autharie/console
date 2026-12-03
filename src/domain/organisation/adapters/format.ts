const DAY_TIME = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
})

const FULL_DAY = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

const MONTH = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })

export const DAY_MS = 864e5

const valid = (iso: string) => !Number.isNaN(new Date(iso).getTime())

export const formatDayTime = (iso: string) => {
  if (!valid(iso)) return '—'
  return DAY_TIME.format(new Date(iso)).replace(',', '')
}

export const formatFullDay = (iso: string | null | undefined) =>
  iso && valid(iso) ? FULL_DAY.format(new Date(iso)) : '—'

export const formatPeriod = (period: string) => {
  const date = new Date(`${period}-01T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? period : MONTH.format(date)
}

export const formatMoney = (minor: number) => `€${(minor / 100).toFixed(2)}`

export const formatMoneyShort = (minor: number) =>
  Number.isInteger(minor / 100) ? `€${minor / 100}` : formatMoney(minor)

export const shortId = (id: string) => id.slice(0, 8)
