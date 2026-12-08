import { fD, fH } from '@/lib/seeded'

export const relative = (at: number, now = Date.now()): string => {
  const minutes = Math.round((now - at) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  if (minutes < 1440) return `${Math.round(minutes / 60)} h ago`
  return `${Math.round(minutes / 1440)} d ago`
}

export const duration = (seconds: number): string => {
  if (seconds >= 3600) return `${+(seconds / 3600).toFixed(1)} h`
  if (seconds >= 60) return `${+(seconds / 60).toFixed(1)} min`
  return `${seconds} s`
}

export const dateTime = (at: number): string => {
  const date = new Date(at)
  return `${fD(date)}, ${fH(date)}`
}

export const initials = (name: string): string =>
  name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
