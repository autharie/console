const STAMP_DAY = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

const two = (n: number) => String(n).padStart(2, '0')

export function formatStamp(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return `${STAMP_DAY.format(date)} ${two(date.getUTCHours())}:${two(date.getUTCMinutes())}`
}

export const shortSubject = (subject: string): string =>
  subject.length > 12 ? `${subject.slice(0, 8)}…` : subject
