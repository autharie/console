import type { CustomDomain } from '../types'

export const INITIAL_DOMAINS: CustomDomain[] = [
  {
    id: '6f3a8c10-4b2e-4d7a-9c51-2e8b0a1d5f01',
    name: 'auth.acme-sante.fr',
    status: 'ok',
    statusLabel: 'Verified',
    certificate: 'Valid until Feb 28, 2027',
  },
  {
    id: '6f3a8c10-4b2e-4d7a-9c51-2e8b0a1d5f02',
    name: 'login.acme-pro.fr',
    status: 'wa',
    statusLabel: 'Waiting for DNS',
    certificate: null,
  },
]

export const DNS_TARGET = 'ingress.fr-par-1.autharie.cloud'
export const VERIFIED_UNTIL = 'Valid until Mar 2, 2027'
