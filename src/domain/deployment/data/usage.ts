import type { ResourceRange } from '../types'

export const RESOURCE_SAMPLES: Record<ResourceRange, Array<[avg: number, peak: number]>> = {
  '1h': [
    [0.9, 1.6],
    [2.6, 2.9],
    [7.1, 7.1],
    [41, 96],
  ],
  '24h': [
    [0.7, 1.9],
    [2.4, 3.1],
    [7.1, 7.1],
    [28, 212],
  ],
  '7d': [
    [0.6, 2.1],
    [2.3, 3.3],
    [7, 7.1],
    [24, 268],
  ],
}

export const RESOURCE_LIMITS = [
  { name: 'CPU', limit: 2, unit: 'vCPU' },
  { name: 'Memory', limit: 4, unit: 'GiB' },
  { name: 'Database', limit: 20, unit: 'GiB' },
  { name: 'Requests per second', limit: 400, unit: 'req/s' },
]

export const TOTAL_MAU = 12480
