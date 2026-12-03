import type { ApiToken, Billing, Credential, Invitation, Invoice, PermissionRow } from '../types'

export const INVITATIONS: Invitation[] = [
  {
    id: 'c4b2d6e1-2a3f-4b7c-9d81-0e1f2a3b4c01',
    email: 'tom.durand@acme-sante.fr',
    role: 'Developer',
    sent: 'Nov 29',
    expires: 'Dec 6',
  },
]

export const API_TOKENS: ApiToken[] = [
  {
    id: 'd5c3e7f2-3b4a-4c8d-8e92-1f2a3b4c5d01',
    name: 'ci-deploy',
    role: 'Developer',
    lastUsed: 'Dec 1 11:15',
    expires: 'Mar 1, 2027',
  },
  {
    id: 'd5c3e7f2-3b4a-4c8d-8e92-1f2a3b4c5d02',
    name: 'terraform',
    role: 'Admin',
    lastUsed: 'Nov 28',
    expires: 'Never',
  },
  {
    id: 'd5c3e7f2-3b4a-4c8d-8e92-1f2a3b4c5d03',
    name: 'grafana-export',
    role: 'Viewer',
    lastUsed: 'Never',
    expires: 'Dec 9, 2026',
  },
]

export const CREDENTIALS: Credential[] = [
  {
    id: 'e6d4f8a3-4c5b-4d9e-9fa3-2a3b4c5d6e01',
    name: 'acme-identity',
    provider: 'SCW',
    region: 'fr-par',
    lastChecked: '5 min ago',
  },
]

export const BILLING: Billing = {
  plan: 'Business pilot',
  card: 'Visa •••• 4242',
  cardExpiry: '08 / 2028',
}

export const INVOICES: Invoice[] = [
  { period: 'November 2026', number: 'AUT-2026-1104', amount: '€0.00' },
  { period: 'October 2026', number: 'AUT-2026-0987', amount: '€0.00' },
  { period: 'September 2026', number: 'AUT-2026-0871', amount: '€0.00' },
]

export const ROLE_COLUMNS = ['Owner', 'Admin', 'Developer', 'Billing', 'Viewer'] as const

export const ASSIGNABLE_ROLES = ['Owner', 'Admin', 'Developer', 'Billing', 'Viewer'] as const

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

export const ORG_QUESTIONS = [
  {
    key: 'role',
    label: 'Your role',
    options: [
      'Founder or CEO',
      'CTO or engineering lead',
      'Software developer',
      'Security or compliance',
      'Product manager',
      'IT or operations',
      'Student or researcher',
      'Other',
    ],
  },
  {
    key: 'industry',
    label: 'Industry',
    options: [
      'Healthcare',
      'Finance and insurance',
      'Public sector',
      'Education',
      'E-commerce and retail',
      'SaaS and software',
      'Media and entertainment',
      'Other',
    ],
  },
  {
    key: 'why',
    label: 'Why Autharie?',
    options: [
      'Replace our current login system',
      'Add login to a new product',
      'Meet compliance or data-residency rules',
      'Control access for AI agents',
      'Lower our identity costs',
      'Just exploring',
      'Other',
    ],
  },
] as const

export const TOKEN_EXPIRY_LABELS = [
  { value: '30', label: 'In 30 days', date: 'Jan 1, 2027' },
  { value: '90', label: 'In 90 days', date: 'Mar 2, 2027' },
  { value: '365', label: 'In 1 year', date: 'Dec 2, 2027' },
  { value: 'never', label: 'Never', date: 'Never' },
] as const

export const SEATS = 5
