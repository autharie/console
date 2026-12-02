import type { Schemas } from '@/api/api.client'
import { MEMBERS } from '@/data/fixtures'
import { ORGANISATION_ID, ORGANISATION_NAME, OWNER_ID } from '@/data/ids'
import { DAY, ago } from './helpers'

export const ORG = {
  ferrislabs: ORGANISATION_ID,
  acme: 'org_acme_robotics',
  lumen: 'org_lumen_health',
  dupont: 'org_maison_dupont',
  northwind: 'org_northwind_bank',
  orbital: 'org_orbital_mail',
  pixel: 'org_pixel_co',
  tessera: 'org_tessera_games',
} as const

/** What each plan allows, as the platform derives it. */
export const PLAN_LIMITS: Record<Schemas.Plan, Schemas.OrganisationLimits> = {
  Free: { max_instances: 1, max_users: 2, max_storage_gb: 1 },
  Starter: { max_instances: 5, max_users: 10, max_storage_gb: 10 },
  Business: { max_instances: 20, max_users: 50, max_storage_gb: 50 },
  Enterprise: { max_instances: 100, max_users: 100, max_storage_gb: 100 },
}

function organisation(
  entry: Pick<Schemas.Organisation, 'id' | 'name' | 'slug' | 'plan' | 'status' | 'owner_id'> & {
    createdDaysAgo: number
    mcp?: boolean
  }
): Schemas.Organisation {
  return {
    id: entry.id,
    name: entry.name,
    slug: entry.slug,
    plan: entry.plan,
    status: entry.status,
    owner_id: entry.owner_id,
    limits: PLAN_LIMITS[entry.plan],
    mcp_enabled: entry.mcp ?? false,
    created_at: ago(entry.createdDaysAgo * DAY),
    updated_at: ago(Math.max(1, Math.floor(entry.createdDaysAgo / 4)) * DAY),
  }
}

export const ORGANISATIONS: Schemas.Organisation[] = [
  organisation({
    id: ORG.acme,
    name: 'Acme Robotics',
    slug: 'acme-robotics',
    plan: 'Starter',
    status: 'Active',
    owner_id: 'usr_acme_ines',
    createdDaysAgo: 74,
  }),
  organisation({
    id: ORG.ferrislabs,
    name: ORGANISATION_NAME,
    slug: 'ferrislabs',
    plan: 'Business',
    status: 'Active',
    owner_id: OWNER_ID,
    createdDaysAgo: 62,
    mcp: true,
  }),
  organisation({
    id: ORG.lumen,
    name: 'Lumen Health',
    slug: 'lumen-health',
    plan: 'Business',
    status: 'Active',
    owner_id: 'usr_lumen_marc',
    createdDaysAgo: 131,
    mcp: true,
  }),
  organisation({
    id: ORG.dupont,
    name: 'Maison Dupont',
    slug: 'maison-dupont',
    plan: 'Free',
    status: 'Active',
    owner_id: 'usr_dupont_claire',
    createdDaysAgo: 9,
  }),
  organisation({
    id: ORG.northwind,
    name: 'Northwind Bank',
    slug: 'northwind-bank',
    plan: 'Enterprise',
    status: 'Active',
    owner_id: 'usr_northwind_sofia',
    createdDaysAgo: 168,
    mcp: true,
  }),
  organisation({
    id: ORG.orbital,
    name: 'Orbital Mail',
    slug: 'orbital-mail',
    plan: 'Starter',
    status: 'Suspended',
    owner_id: 'usr_orbital_tom',
    createdDaysAgo: 203,
  }),
  organisation({
    id: ORG.pixel,
    name: 'Pixel & Co',
    slug: 'pixel-co',
    plan: 'Free',
    status: 'Active',
    owner_id: 'usr_pixel_jade',
    createdDaysAgo: 27,
  }),
  organisation({
    id: ORG.tessera,
    name: 'Tessera Games',
    slug: 'tessera-games',
    plan: 'Business',
    status: 'Active',
    owner_id: 'usr_tessera_yann',
    createdDaysAgo: 95,
  }),
]

export const MEMBER_COUNTS: Record<string, number> = {
  [ORG.acme]: 6,
  [ORG.ferrislabs]: MEMBERS.length,
  [ORG.lumen]: 23,
  [ORG.dupont]: 1,
  [ORG.northwind]: 48,
  [ORG.orbital]: 3,
  [ORG.pixel]: 2,
  [ORG.tessera]: 12,
}
