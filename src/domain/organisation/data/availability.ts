import { fD, NOW } from '@/lib/seeded'

import type { StatusTone } from '@/components/mockup/status'

export type AvailabilityDay = { tone: StatusTone; date: string; label: string }

const DAY_MS = 864e5

export const AVAILABILITY_90: AvailabilityDay[] = Array.from({ length: 90 }, (_, i) => {
  const date = fD(new Date(NOW.getTime() - (89 - i) * DAY_MS))
  if (i === 31) {
    return { tone: 'er', date, label: 'Down 14 min · data plane fr-par-1 restarted' }
  }
  if (i === 71) return { tone: 'wa', date, label: 'Degraded 22 min · token p95 above 800 ms' }
  return { tone: 'ok', date, label: 'Operational' }
})

export const AVAILABILITY_30 = AVAILABILITY_90.slice(-30)
