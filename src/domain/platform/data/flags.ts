import { TENANTS } from '@/domain/shared/data/tenants'
import type { Flag, FlagOverride } from '../types'

const tenantId = (slug: string): string => {
  const tenant = TENANTS.find((t) => t.slug === slug)
  if (!tenant) throw new Error(`Unknown tenant ${slug}`)
  return tenant.id
}

const ov = (value: boolean, by: string, at: string): FlagOverride => ({ value, by, at })

const seedFlags = (): Flag[] => [
  {
    key: 'agents',
    description: 'MCP agents and policies',
    defaultOn: false,
    overrides: {
      [tenantId('acme-sante')]: ov(true, 'Nathael B.', 'Nov 2'),
      [tenantId('clinique-sud')]: ov(true, 'Léa M.', 'Oct 14'),
      [tenantId('mutuelle-horizon')]: ov(true, 'Nathael B.', 'Sep 30'),
      [tenantId('kine-connect')]: ov(true, 'Nathael B.', 'Nov 28'),
      [tenantId('old-labs')]: ov(false, 'Léa M.', 'Aug 3'),
    },
  },
  {
    key: 'customer_cloud',
    description: 'Deploy on a customer data plane',
    defaultOn: false,
    overrides: {
      [tenantId('clinique-sud')]: ov(true, 'Nathael B.', 'Oct 14'),
      [tenantId('acme-sante')]: ov(true, 'Léa M.', 'Nov 9'),
    },
  },
  {
    key: 'advanced_audit',
    description: 'Audit log export and 12-month retention',
    defaultOn: false,
    overrides: {
      [tenantId('clinique-sud')]: ov(true, 'Léa M.', 'Oct 14'),
      [tenantId('mutuelle-horizon')]: ov(true, 'Nathael B.', 'Oct 2'),
    },
  },
  {
    key: 'custom_domains',
    description: 'Serve the login pages on the customer domain',
    defaultOn: true,
    overrides: {
      [tenantId('old-labs')]: ov(false, 'Léa M.', 'Aug 3'),
      [tenantId('pharmalib')]: ov(false, 'Nathael B.', 'Nov 21'),
    },
  },
  {
    key: 'new_theme_editor',
    description: 'Beta: the new authentication pages builder',
    defaultOn: false,
    overrides: { [tenantId('acme-sante')]: ov(true, 'Nathael B.', 'Nov 30') },
  },
]

const AREAS = [
  'login',
  'mfa',
  'audit',
  'export',
  'sso',
  'scim',
  'theme',
  'email',
  'webhooks',
  'api',
  'agents',
  'policy',
]
const KINDS = ['beta', 'v2', 'preview', 'limits', 'rollout', 'legacy', 'fast_path', 'ui']

const overridesFor = (hash: number, n: number): Record<string, FlagOverride> => {
  const overrides: Record<string, FlagOverride> = {}
  TENANTS.forEach((tenant, i) => {
    const r = (hash >>> (i * 3)) & 7
    if (r === 0) overrides[tenant.id] = ov(true, 'Nathael B.', `Nov ${1 + (n % 28)}`)
    else if (r === 1 && hash & 1) overrides[tenant.id] = ov(false, 'Léa M.', `Oct ${1 + (n % 28)}`)
  })
  return overrides
}

const generatedFlags = (): Flag[] => {
  let n = 0
  return AREAS.flatMap((area) =>
    KINDS.map((kind) => {
      n += 1
      const hash = (n * 2654435761) >>> 0
      return {
        key: `${area}_${kind}`,
        description: `Experimental: ${area} ${kind.replace('_', ' ')}`,
        defaultOn: (hash >>> 5) % 4 === 0,
        overrides: overridesFor(hash, n),
      }
    })
  )
}

export const buildFlags = (): Flag[] => [...seedFlags(), ...generatedFlags()]
