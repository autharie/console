import { ID } from './ids'
import type { Application } from '../types'

export const APPLICATIONS: Application[] = [
  {
    id: ID.app[0],
    name: 'Patient portal',
    type: 'Single-page app',
    clientId: 'patient-portal-spa',
    lastUsed: '2 min ago',
    usage: '8,412',
    usageUnit: 'sign-ins',
    redirectUris: ['https://app.acme-sante.fr/callback', 'http://localhost:5173/callback'],
  },
  {
    id: ID.app[1],
    name: 'Practitioner app',
    type: 'Native',
    clientId: 'practitioner-mobile',
    lastUsed: '6 min ago',
    usage: '2,930',
    usageUnit: 'sign-ins',
    redirectUris: ['fr.acmesante.pro://oauth'],
  },
  {
    id: ID.app[2],
    name: 'Back office',
    type: 'Web server',
    clientId: 'backoffice-web',
    lastUsed: '1 h ago',
    usage: '214',
    usageUnit: 'sign-ins',
    redirectUris: ['https://admin.acme-sante.fr/auth/callback'],
  },
  {
    id: ID.app[3],
    name: 'Billing service',
    type: 'Machine to machine',
    clientId: 'billing-svc',
    lastUsed: '12 s ago',
    usage: '41,022',
    usageUnit: 'tokens',
    redirectUris: [],
  },
]
