import type { UpgradeRequest } from '../types'

export const UPGRADE_REQUESTS: UpgradeRequest[] = [
  {
    id: 'a8d3b1e0-6c2f-4e75-b194-0f5a7c2d9e01',
    dataPlane: 'de-fra-1',
    version: '1.4.2',
    status: 'in',
    label: 'Running · step 2 of 4',
    requested: 'Today 09:02',
  },
  {
    id: 'a8d3b1e0-6c2f-4e75-b194-0f5a7c2d9e02',
    dataPlane: 'nl-ams-1',
    version: '1.4.2',
    status: 'ok',
    label: 'Done',
    requested: 'Nov 30',
  },
  {
    id: 'a8d3b1e0-6c2f-4e75-b194-0f5a7c2d9e03',
    dataPlane: 'fr-par-1',
    version: '1.4.2',
    status: 'ok',
    label: 'Done',
    requested: 'Nov 30',
  },
  {
    id: 'a8d3b1e0-6c2f-4e75-b194-0f5a7c2d9e04',
    dataPlane: 'clinique-sud-k3s',
    version: '1.4.2',
    status: 'ok',
    label: 'Done (by customer)',
    requested: 'Nov 29',
  },
]

export const UPGRADE_VERSIONS = ['1.4.3', '1.4.2'] as const
