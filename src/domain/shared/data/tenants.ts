import { ID } from './ids'
import type { Tenant } from '../types'

const t = (
  id: string,
  name: string,
  slug: string,
  plan: string,
  status: Tenant['status'],
  statusLabel: string,
  deployments: number,
  members: number
): Tenant => ({ id, name, slug, plan, status, statusLabel, deployments, members })

export const TENANTS: Tenant[] = [
  t(ID.tenant.acmeSante, 'Acme Santé', 'acme-sante', 'Business', 'ok', 'Pilot', 4, 5),
  t(ID.tenant.cliniqueSud, 'Clinique Sud', 'clinique-sud', 'Enterprise', 'ok', 'Active', 3, 12),
  t(
    ID.tenant.mutuelleHorizon,
    'Mutuelle Horizon',
    'mutuelle-horizon',
    'Business',
    'ok',
    'Active',
    6,
    9
  ),
  t(ID.tenant.kineConnect, 'Kiné Connect', 'kine-connect', 'Starter', 'ok', 'Pilot', 1, 2),
  t(ID.tenant.pharmalib, 'Pharmalib', 'pharmalib', 'Starter', 'wa', 'Payment overdue', 2, 3),
  t(ID.tenant.oldLabs, 'Old Labs', 'old-labs', 'Starter', 'er', 'Suspended', 0, 1),
]
