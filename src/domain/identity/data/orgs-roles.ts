import type { IdentityRole } from '../types'

export const IDENTITY_ROLES: IdentityRole[] = [
  {
    id: 'b2d15f80-4c63-4e2b-8a79-3f8c1d6e2b01',
    name: 'patient',
    description: 'Can book and see own appointments',
    users: 11840,
    usedBy: 'Patient portal',
    includes: [],
  },
  {
    id: 'b2d15f80-4c63-4e2b-8a79-3f8c1d6e2b02',
    name: 'practitioner',
    description: 'Can see patients assigned to them',
    users: 352,
    usedBy: 'Practitioner app',
    includes: ['patient'],
  },
  {
    id: 'b2d15f80-4c63-4e2b-8a79-3f8c1d6e2b03',
    name: 'admin',
    description: 'Back office access',
    users: 12,
    usedBy: 'Back office',
    includes: ['practitioner', 'support'],
  },
  {
    id: 'b2d15f80-4c63-4e2b-8a79-3f8c1d6e2b04',
    name: 'support',
    description: 'Read users, reset passwords',
    users: 6,
    usedBy: 'Back office, support-bot',
    includes: [],
  },
]

export const DEFAULT_ROLE_NAMES = ['patient']
