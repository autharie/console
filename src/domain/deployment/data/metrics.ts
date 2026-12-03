import type { Metric } from '../types'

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

export const QUOTAS = [
  { label: 'Monthly active users', value: 12480, max: 25000 },
  { label: 'Realms', value: 2, max: 5 },
  { label: 'Applications', value: 6, max: 20 },
  { label: 'Agents', value: 2, max: 3 },
]
