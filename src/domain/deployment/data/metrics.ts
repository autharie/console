import { fD, NOW } from '@/lib/seeded'

import type { Metric, UptimeDay } from '../types'

export const METRICS: Metric[] = [
  {
    key: 'req',
    label: 'Requests',
    unit: 'requests',
    byRange: {
      '24h': { value: 186000, delta: -4.2 },
      '7d': { value: 1310000, delta: 6.1 },
      '30d': { value: 5400000, delta: 11.8 },
    },
  },
  {
    key: 'sig',
    label: 'Sign-ins',
    unit: 'sign-ins',
    byRange: {
      '24h': { value: 4912, delta: 3.1 },
      '7d': { value: 33870, delta: 5.0 },
      '30d': { value: 141200, delta: 9.6 },
    },
  },
  {
    key: 'mau',
    label: 'Active users',
    unit: 'active users',
    byRange: {
      '24h': { value: 3240, delta: 2.0 },
      '7d': { value: 8905, delta: 4.4 },
      '30d': { value: 12480, delta: 8.2 },
    },
  },
  {
    key: 'tok',
    label: 'Tokens issued',
    unit: 'tokens',
    byRange: {
      '24h': { value: 41020, delta: 1.2 },
      '7d': { value: 281400, delta: 3.9 },
      '30d': { value: 1180000, delta: 9.5 },
    },
  },
]

export const METRIC_KEYS = METRICS.map((m) => m.key)

const DAY = 864e5

export const UPTIME: UptimeDay[] = Array.from({ length: 90 }, (_, i) => {
  const date = fD(new Date(NOW.getTime() - (89 - i) * DAY))
  if (i === 31) return { status: 'er', date, note: 'Down 14 min · data plane fr-par-1 restarted' }
  if (i === 71) return { status: 'wa', date, note: 'Degraded 22 min · token p95 above 800 ms' }
  return { status: 'ok', date, note: 'Operational' }
})

export const TRAFFIC_DIVISOR = { '24h': 6, '7d': 2.4, '30d': 1.6 } as const

export const ACTIVITY = [
  {
    icon: 'sliders',
    name: 'Network access changed',
    sub: 'Léa M. · 2 ranges',
    time: '10 hours ago',
  },
  { icon: 'up', name: 'Upgraded', sub: '0.9.0 → 0.9.1', time: 'Nov 24' },
  { icon: 'palette', name: 'Login theme updated', sub: 'realm customers', time: 'Nov 20' },
  { icon: 'db', name: 'Restore test passed', sub: '4 min, snapshot of Dec 1', time: 'Dec 1' },
  { icon: 'pen', name: 'Instance created', sub: 'by Nathael B.', time: 'Mar 4' },
] as const

export const QUOTAS = [
  { label: 'Monthly active users', value: 12480, max: 25000 },
  { label: 'Realms', value: 2, max: 5 },
  { label: 'Applications', value: 6, max: 20 },
  { label: 'Agents', value: 2, max: 3 },
]
