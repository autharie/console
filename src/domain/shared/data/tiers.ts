import type { Tier } from '../types'

export const TIERS: Tier[] = [
  {
    name: 'Starter',
    basePrice: 49,
    includedMau: 1000,
    overagePerMau: 0.05,
    blurb: '1,000 MAU included, shared data plane',
    dataPlane: 'Shared',
    backups: 'Daily',
    sla: '99.5%',
    regions: ['fr-par', 'nl-ams'],
  },
  {
    name: 'Business',
    basePrice: 390,
    includedMau: 25000,
    overagePerMau: 0.02,
    blurb: '25,000 MAU included, verified daily backups',
    dataPlane: 'Shared',
    backups: 'Verified daily',
    sla: '99.9%',
    regions: ['fr-par', 'nl-ams', 'pl-waw'],
  },
  {
    name: 'Enterprise',
    basePrice: 0,
    includedMau: 0,
    overagePerMau: 0,
    blurb: 'Dedicated data plane in your cloud',
    dataPlane: 'Dedicated, in your cloud',
    backups: 'Verified daily',
    sla: '99.99%',
    regions: ['fr-par', 'nl-ams', 'pl-waw'],
  },
]
