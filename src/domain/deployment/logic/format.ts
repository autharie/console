import { fD, fmt } from '@/lib/seeded'

const pad = (n: number) => String(n).padStart(2, '0')

const sameDay = (t: number) => new Date(t).toDateString() === new Date().toDateString()

export function formatLineTime(t: number): string {
  const d = new Date(t)
  const day = sameDay(t) ? '' : fD(d) + ' '
  const ms = String(d.getMilliseconds()).padStart(3, '0')
  return `${day}${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${ms}`
}

export function formatClock(t: number, seconds = false): string {
  const d = new Date(t)
  const day = sameDay(t) ? '' : fD(d) + ' '
  const sec = seconds ? ':' + pad(d.getSeconds()) : ''
  return `${day}${pad(d.getHours())}:${pad(d.getMinutes())}${sec}`
}

export const formatMs = (v: number): string =>
  v >= 1000 ? (v / 1000).toFixed(2) + ' s' : fmt(Math.round(v)) + ' ms'

export function downloadText(name: string, mime: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}
