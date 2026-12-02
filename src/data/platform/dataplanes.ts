import type { Schemas } from '@/api/api.client'
import { DAY, MINUTE, ago } from './helpers'
import { ORG } from './organisations'

/**
 * The installation's clusters, one in each state the console has to draw:
 *
 * - paris: shared, healthy, plenty of room.
 * - amsterdam: shared, quiet for 38 minutes -- its credential was re-issued
 *   and the chart was never updated, which the trail says.
 * - frankfurt: shared and nearly full on CPU and memory.
 * - northwind: reserved to one organisation.
 * - ferrislabs: the customer console's own bring-your-own-cloud cluster.
 * - warsaw: another customer's own cloud, still being created.
 */
export const PLANE = {
  paris: 'a3f1c9e2-7b4d-4c1a-9e55-2f8d6b0a1c31',
  amsterdam: '5be07d48-31c6-4a0f-8d92-6c4e1f7a20b9',
  frankfurt: 'c9d2a6f0-84e1-4b37-a1d5-0e93b7c52f68',
  northwind: '27ab5e91-c0d3-4f68-b2a4-93d1e8f6a057',
  ferrislabs: '8d63f0a4-1e92-4b5c-a7d8-45c2e9b013f7',
  warsaw: '0e8a41b7-9f25-4d3c-86e0-b1c7a24d5e93',
} as const

export const API_URL = 'https://api.autharie.dev'
export const ISSUER_URL = 'https://auth.autharie.dev/realms/master'

/** FerrisLabs' bring-your-own-cloud deployment, as the customer fixtures name it. */
export const FERRISLABS_CREDENTIAL = 'cred_prod'
export const FERRISLABS_DEPLOYMENT = 'dep_byoc_prod'

/** The cloud account behind the cluster still being created, and its deployment. */
export const WARSAW_CREDENTIAL = 'cred_lumen_scw'
export const WARSAW_DEPLOYMENT = 'dep_lumen_byoc'

/**
 * How long ago each reporting cluster last spoke.
 *
 * Kept apart from the clusters so it can be re-applied each time they are
 * read: a fixed timestamp would turn a healthy cluster into a stale one five
 * minutes after the page opened, and nothing in the mockup would be reporting.
 */
const REPORTING_AGO: Record<string, number> = {
  [PLANE.paris]: 11_000,
  [PLANE.frankfurt]: 24_000,
  [PLANE.northwind]: 17_000,
  [PLANE.ferrislabs]: 8_000,
}

export const herald = (id: string): Schemas.HeraldBinding => ({
  client_id: `herald-${id.slice(0, 8)}`,
  subject: `service-account-herald-${id.slice(0, 8)}`,
})

export const DATAPLANES: Schemas.DataPlane[] = [
  {
    id: PLANE.paris,
    region: 'fr-par',
    status: 'active',
    allocation: 'shared',
    capacity: { cpu_millis: 16_000, memory_mib: 65_536, storage_gib: 800, max_deployments: 40 },
    created_at: ago(120 * DAY),
    last_seen_at: ago(REPORTING_AGO[PLANE.paris]),
    operator_version: '0.1.3',
    gateway_address: '51.159.82.14',
    herald: herald(PLANE.paris),
  },
  {
    id: PLANE.amsterdam,
    region: 'nl-ams',
    status: 'active',
    allocation: 'shared',
    capacity: { cpu_millis: 8_000, memory_mib: 32_768, storage_gib: 400, max_deployments: 20 },
    created_at: ago(90 * DAY),
    last_seen_at: ago(38 * MINUTE),
    operator_version: '0.1.2',
    gateway_address: '51.158.201.37',
    herald: herald(PLANE.amsterdam),
  },
  {
    id: PLANE.frankfurt,
    region: 'de-fra',
    status: 'active',
    allocation: 'shared',
    capacity: { cpu_millis: 6_000, memory_mib: 12_288, storage_gib: 160, max_deployments: 5 },
    created_at: ago(75 * DAY),
    last_seen_at: ago(REPORTING_AGO[PLANE.frankfurt]),
    operator_version: '0.1.2',
    gateway_address: '195.154.77.209',
    herald: herald(PLANE.frankfurt),
  },
  {
    id: PLANE.northwind,
    region: 'fr-par-northwind',
    status: 'active',
    allocation: { dedicated: { organisation_id: ORG.northwind } },
    capacity: { cpu_millis: 12_000, memory_mib: 49_152, storage_gib: 600 },
    created_at: ago(14 * DAY),
    last_seen_at: ago(REPORTING_AGO[PLANE.northwind]),
    operator_version: '0.1.2',
    gateway_address: '51.159.116.8',
    herald: herald(PLANE.northwind),
  },
  {
    id: PLANE.ferrislabs,
    region: 'fr-par-ferrislabs',
    status: 'active',
    allocation: {
      customer: {
        credential_id: FERRISLABS_CREDENTIAL,
        deployment_id: FERRISLABS_DEPLOYMENT,
        organisation_id: ORG.ferrislabs,
      },
    },
    capacity: { cpu_millis: 8_000, memory_mib: 32_768, storage_gib: 200 },
    created_at: ago(21 * DAY),
    last_seen_at: ago(REPORTING_AGO[PLANE.ferrislabs]),
    operator_version: '0.1.3',
    herald: herald(PLANE.ferrislabs),
  },
  {
    id: PLANE.warsaw,
    region: 'pl-waw',
    status: 'provisioning',
    allocation: {
      customer: {
        credential_id: WARSAW_CREDENTIAL,
        deployment_id: WARSAW_DEPLOYMENT,
        organisation_id: ORG.lumen,
      },
    },
    capacity: { cpu_millis: 6_000, memory_mib: 12_288, storage_gib: 120 },
    created_at: ago(2 * DAY),
    last_seen_at: null,
    operator_version: null,
  },
]

/** The clusters as they read right now: the reporting ones just reported. */
export function withFreshHeartbeats(planes: Schemas.DataPlane[]): Schemas.DataPlane[] {
  return planes.map((plane) =>
    plane.id in REPORTING_AGO ? { ...plane, last_seen_at: ago(REPORTING_AGO[plane.id]) } : plane
  )
}
