import type { Release } from '../types'

export const RELEASES: Release[] = [
  {
    version: '0.9.2',
    risk: 'none',
    upgradesFrom: '0.9.0, 0.9.1',
    minOperator: '1.4.0',
    published: 'Nov 30',
    deployments: 14,
    notes: 'Fixes token refresh under load.',
  },
  {
    version: '0.9.1',
    risk: 'none',
    upgradesFrom: '0.9.0',
    minOperator: '1.4.0',
    published: 'Nov 18',
    deployments: 21,
    notes: 'Agent policies: weekday conditions.',
  },
  {
    version: '0.9.0',
    risk: 'breaking',
    upgradesFrom: '0.8.4',
    minOperator: '1.4.0',
    published: 'Oct 29',
    deployments: 3,
    notes: 'New sessions schema; 2 min write freeze.',
  },
  {
    version: '0.8.4',
    risk: 'none',
    upgradesFrom: '0.8.3',
    minOperator: '1.3.0',
    published: 'Oct 2',
    deployments: 0,
    notes: 'Security fix for PKCE validation.',
  },
]
