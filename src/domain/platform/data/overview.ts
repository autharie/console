import type { FleetVersion, Signal, StaffAction } from '../types'

export const SIGNALS: Signal[] = [
  {
    id: 'f2c7d9a0-3b1e-4d58-a6c4-8e0b5a1d7f01',
    tone: 'er',
    title: 'de-fra-1 has no storage class "fast-ssd"',
    detail: 'acme-eu (Acme Santé) failed to provision · 09:41',
    dataPlane: 'de-fra-1',
  },
  {
    id: 'f2c7d9a0-3b1e-4d58-a6c4-8e0b5a1d7f02',
    tone: 'wa',
    title: 'nl-ams-1 CPU reserved at 88%',
    detail: '2 more Business deployments will not fit',
    dataPlane: 'nl-ams-1',
  },
]

export const FLEET_VERSIONS: FleetVersion[] = [
  { version: '0.9.2', deployments: 14 },
  { version: '0.9.1', deployments: 21 },
  { version: '0.9.0', deployments: 3 },
]

export const FLEET_TOTAL = 38

export const STAFF_ACTIONS: StaffAction[] = [
  { who: 'Nathael B.', what: 'raised Acme Santé to 6 deployments', when: 'Dec 1' },
  { who: 'Léa M.', what: 'published 0.9.2', when: 'Nov 30' },
  { who: 'Nathael B.', what: 'drained de-fra-2', when: 'Nov 26' },
]
