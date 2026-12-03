import type {
  BackupSchedule,
  Cidr,
  GeneralSettings,
  Grant,
  Offer,
  Snapshot,
  VersionHistoryEntry,
} from '../types'

export const DEFAULT_GENERAL: GeneralSettings = {
  name: 'acme-prod',
  description: 'Production identity for patients and practitioners',
  window: 'sun-03',
}

export const WINDOWS = [
  { value: 'sun-03', label: 'Sunday 03:00–05:00' },
  { value: 'sat-02', label: 'Saturday 02:00–04:00' },
  { value: 'daily-04', label: 'Every day 04:00–05:00' },
]

export const DEFAULT_SCHEDULE: BackupSchedule = {
  frequency: 'Every day',
  at: '03:00',
  retention: '30 days',
}

export const FREQUENCIES = ['Every day', 'Every 6 hours', 'Every hour']
export const SCHEDULE_TIMES = ['01:00', '02:00', '03:00', '04:00']
export const RETENTIONS = ['7 days', '30 days', '90 days']
export const RESTORE_DATA_PLANES = ['fr-par-1', 'nl-ams-1']

export const INITIAL_SNAPSHOTS: Snapshot[] = [
  ['5a0c1f10-7b2e-4d3a-9c41-1e8f0a2b6d01', 'Dec 2, 03:00', '412 MB', 'Scheduled'],
  ['5a0c1f10-7b2e-4d3a-9c41-1e8f0a2b6d02', 'Dec 1, 03:00', '409 MB', 'Scheduled'],
  ['5a0c1f10-7b2e-4d3a-9c41-1e8f0a2b6d03', 'Nov 30, 15:12', '405 MB', 'Manual · before 0.9.1'],
  ['5a0c1f10-7b2e-4d3a-9c41-1e8f0a2b6d04', 'Nov 30, 03:00', '405 MB', 'Scheduled'],
].map(([id, name, size, kind]) => ({
  id,
  name,
  size,
  kind,
  status: 'ok' as const,
  statusLabel: 'Verified',
}))

export const INITIAL_CIDRS: Cidr[] = [
  { id: 'c3a91e20-5d7b-4f18-8a64-2b0e7d9f1c01', range: '203.0.113.0/24', label: 'Office Paris' },
  { id: 'c3a91e20-5d7b-4f18-8a64-2b0e7d9f1c02', range: '198.51.100.14/32', label: 'CI runner' },
]

export const MY_ADDRESS = '92.184.12.8'

export const INITIAL_GRANTS: Grant[] = [
  {
    id: 'd7e20b41-3c8a-4e95-b1f6-4a9c0d2e8b01',
    name: 'Nathael Bonnal',
    issued: 'Today 09:12',
    expires: 'in 6 min',
    state: 'active',
  },
  {
    id: 'd7e20b41-3c8a-4e95-b1f6-4a9c0d2e8b02',
    name: 'Léa Martin',
    issued: 'Dec 1 17:58',
    expires: '',
    state: 'expired',
  },
]

export const GRANT_DURATIONS = ['15 minutes', '1 hour', '4 hours']

export const VERSION_HISTORY: VersionHistoryEntry[] = [
  {
    id: 'e1f30c52-4d9b-4a07-8c26-5b0d1e3f9a01',
    date: 'Nov 24, 03:06',
    change: '0.9.0 → 0.9.1',
    by: 'Automatic',
  },
  {
    id: 'e1f30c52-4d9b-4a07-8c26-5b0d1e3f9a02',
    date: 'Oct 30, 03:04',
    change: '0.8.4 → 0.9.0',
    by: 'Nathael B.',
  },
  {
    id: 'e1f30c52-4d9b-4a07-8c26-5b0d1e3f9a03',
    date: 'Oct 5, 03:02',
    change: '0.8.3 → 0.8.4',
    by: 'Automatic',
  },
]

export const UPGRADE_CHANGES = [
  {
    tag: 'Fix',
    brand: false,
    text: 'Token refresh no longer fails under load above 300 requests per second.',
  },
  { tag: 'Fix', brand: false, text: 'Passkey sign-in works in Safari 18 web views.' },
  { tag: 'New', brand: true, text: 'Weekday conditions in agent policies.' },
]

export const OFFERS: Offer[] = [
  { name: 'Starter', price: '€49', spec: '1 vCPU, 2 GiB, 5 GiB database, 1 replica' },
  { name: 'Business', price: '€390', spec: '2 vCPU, 4 GiB, 20 GiB database, 2 replicas' },
]

export const OFFER_SIZING: Record<string, [number, number, number, number]> = {
  Business: [2, 4, 20, 2],
  Starter: [1, 2, 5, 1],
}

export const EXIT_REASONS = [
  'Project finished or test is over',
  'Too expensive',
  'A feature is missing',
  'Technical problems',
  'Moving to another solution',
  'Other',
]

export const EXIT_SCORES = [
  { value: 1, label: 'Not at all' },
  { value: 2, label: '' },
  { value: 3, label: 'Maybe' },
  { value: 4, label: '' },
  { value: 5, label: 'Definitely' },
]
