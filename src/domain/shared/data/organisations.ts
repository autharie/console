import { ID } from './ids'
import type { Organisation } from '../types'

export const ORGANISATIONS: Organisation[] = [
  {
    id: ID.org.acmeSante,
    name: 'Acme Santé',
    initials: 'AS',
    plan: 'Business',
    ref: 'org_7f3k29qa',
  },
  { id: ID.org.acmeLabs, name: 'Acme Labs', initials: 'AL', plan: 'Starter', ref: 'org_2m8x41jd' },
]
