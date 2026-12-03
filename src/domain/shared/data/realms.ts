import { ID } from './ids'
import type { Realm } from '../types'

export const REALMS: Realm[] = [
  {
    id: ID.realm.customers,
    deploymentId: ID.dep.acmeProd,
    name: 'customers',
    mau: 12210,
    applications: 4,
  },
  { id: ID.realm.staff, deploymentId: ID.dep.acmeProd, name: 'staff', mau: 270, applications: 2 },
]

export const ISSUER = 'https://auth.acme-sante.fr/realms/customers'
