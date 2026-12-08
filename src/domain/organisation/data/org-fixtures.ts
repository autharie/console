import type { PermissionRow } from '../types'

export const ROLE_COLUMNS = ['Owner', 'Admin', 'Developer', 'Billing', 'Viewer'] as const

export const PERMISSION_MATRIX: PermissionRow[] = [
  { label: 'View deployments', grants: [true, true, true, true, true] },
  { label: 'Create and delete deployments', grants: [true, true, false, false, false] },
  {
    label: 'Operate deployments (restart, upgrade, restore)',
    grants: [true, true, true, false, false],
  },
  {
    label: 'Manage identities (users, apps, branding)',
    grants: [true, true, true, false, false],
  },
  { label: 'Manage members and roles', grants: [true, true, false, false, false] },
  { label: 'View and manage billing', grants: [true, false, false, true, false] },
]

export const ORG_PERMISSIONS = [
  'View deployments',
  'Create and delete deployments',
  'Operate deployments',
  'Manage identities',
  'Manage members and roles',
  'View and manage billing',
]
