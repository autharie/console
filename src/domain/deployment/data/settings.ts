import type { GeneralSettings, Grant } from '../types'

export const DEFAULT_GENERAL: GeneralSettings = {
  name: 'acme-prod',
  description: 'Production identity for patients and practitioners',
  window: 'sun-03',
}

export const SCHEDULE_TIMES = ['01:00', '02:00', '03:00', '04:00']
export const RETENTIONS = ['7 days', '30 days', '90 days']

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

export const USED_STORAGE_GIB = 7.1
export const USED_CPU = 0.9
export const USED_MEMORY_GIB = 2.6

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
