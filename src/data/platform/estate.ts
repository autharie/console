import type { Schemas } from '@/api/api.client'
import { DEPLOYMENTS as FERRISLABS_DEPLOYMENTS } from '@/data/fixtures'
import { DAY, ago, hexOf } from './helpers'
import { PLANE, WARSAW_CREDENTIAL, WARSAW_DEPLOYMENT } from './dataplanes'
import { ORG } from './organisations'

/** Where each plane sits, by the region the estate screen names. */
export const REGION: Record<string, string> = {
  [PLANE.paris]: 'fr-par',
  [PLANE.amsterdam]: 'nl-ams',
  [PLANE.frankfurt]: 'de-fra',
  [PLANE.northwind]: 'fr-par-northwind',
  [PLANE.ferrislabs]: 'fr-par-ferrislabs',
  [PLANE.warsaw]: 'pl-waw',
}

const RESOURCES: Record<Schemas.Offer, Schemas.DeploymentResources> = {
  free: { cpu_millis: 250, memory_mib: 512, storage_gib: 5 },
  sandbox: { cpu_millis: 500, memory_mib: 1024, storage_gib: 10 },
  standard: { cpu_millis: 1000, memory_mib: 2048, storage_gib: 20 },
  scale: { cpu_millis: 2000, memory_mib: 4096, storage_gib: 40 },
  private: { cpu_millis: 4000, memory_mib: 8192, storage_gib: 80 },
}

interface Spec {
  id: string
  name: string
  organisation: { id: string; name: string }
  kind: Schemas.DeploymentKind
  version: string
  environment: Schemas.Environment
  offer: Schemas.Offer
  status: Schemas.DeploymentStatus
  plane: string
  ageDays: number
  autoUpgrade?: Schemas.AutoUpgradePolicy
  distribution?: Schemas.Distribution
}

const owner = (organisationId: string) => `usr_owner_${organisationId.slice(4, 10)}`

function row(spec: Spec): Schemas.EstateDeployment {
  const created = ago(spec.ageDays * DAY)

  return {
    region: REGION[spec.plane],
    organisation: spec.organisation,
    deployment: {
      id: spec.id,
      name: spec.name,
      kind: spec.kind,
      version: spec.version,
      environment: spec.environment,
      offer: spec.offer,
      status: spec.status,
      organisation_id: spec.organisation.id,
      dataplane_id: spec.plane,
      namespace: `${spec.name}-${hexOf(spec.id, 6)}`,
      resources: RESOURCES[spec.offer],
      distribution: spec.distribution ?? 'shared',
      auto_upgrade: spec.autoUpgrade ?? 'patch',
      created_at: created,
      updated_at: created,
      deployed_at: created,
      created_by: owner(spec.organisation.id),
      iam_settings: {},
      log_shipping_enabled: false,
      network_access: { kind: 'open' },
      topology: { database_instances: 1, replicas: 1 },
    },
  }
}

const owned = (id: string, name: string) => ({ id, name })

const ferrislabs = owned(ORG.ferrislabs, 'FerrisLabs inc')
const acme = owned(ORG.acme, 'Acme Robotics')
const lumen = owned(ORG.lumen, 'Lumen Health')
const northwind = owned(ORG.northwind, 'Northwind Bank')
const orbital = owned(ORG.orbital, 'Orbital Mail')
const pixel = owned(ORG.pixel, 'Pixel & Co')
const tessera = owned(ORG.tessera, 'Tessera Games')

/**
 * What the customer console already shows for FerrisLabs, placed on a plane.
 *
 * The id, name, status, size and distribution are the customer fixtures' own,
 * so a deployment reads the same from either side. One that is not listed
 * here is taken for a small development instance on the Paris cluster.
 */
const FERRISLABS_PLACED: Record<
  string,
  Pick<Spec, 'version' | 'environment' | 'offer' | 'plane'>
> = {
  dep_iam: { version: '0.9.2', environment: 'production', offer: 'standard', plane: PLANE.paris },
  dep_byoc_prod: {
    version: '0.9.3',
    environment: 'production',
    offer: 'private',
    plane: PLANE.ferrislabs,
  },
  dep_auth_staging: {
    version: '0.9.3',
    environment: 'staging',
    offer: 'sandbox',
    plane: PLANE.paris,
  },
  dep_legacy_sso: {
    version: '26.1.4',
    environment: 'production',
    offer: 'scale',
    plane: PLANE.paris,
  },
  dep_sandbox_test: {
    version: '0.9.3',
    environment: 'development',
    offer: 'free',
    plane: PLANE.paris,
  },
}

const FERRISLABS_DEFAULT: Pick<Spec, 'version' | 'environment' | 'offer' | 'plane'> = {
  version: '0.9.3',
  environment: 'development',
  offer: 'sandbox',
  plane: PLANE.paris,
}

const FERRISLABS_ROWS: Schemas.EstateDeployment[] = FERRISLABS_DEPLOYMENTS.map((entry) => {
  const built = row({
    id: entry.id,
    name: entry.name,
    organisation: ferrislabs,
    kind: entry.kind,
    status: entry.status,
    ageDays: 0,
    ...(FERRISLABS_PLACED[entry.id] ?? FERRISLABS_DEFAULT),
  })

  return {
    ...built,
    deployment: {
      ...built.deployment,
      created_at: entry.created_at,
      updated_at: entry.created_at,
      deployed_at: entry.created_at,
      namespace: entry.namespace,
      resources: entry.resources,
      distribution: entry.distribution,
      offer: entry.offer ?? built.deployment.offer,
    },
  }
})

const warsawDistribution: Schemas.Distribution = {
  customer_cloud: {
    credential_id: WARSAW_CREDENTIAL,
    profile: {
      control_plane: { id: 'kapsule-dedicated-4', kind: 'dedicated', monthly_price: 7200 },
      min_nodes: 2,
      max_nodes: 4,
      mode: 'ha',
      node_type: 'PRO2-S',
      replication: 2,
    },
  },
}

export const ESTATE: Schemas.EstateDeployment[] = [
  ...FERRISLABS_ROWS,

  row({
    id: 'dep_acme_prod',
    name: 'acme-prod',
    organisation: acme,
    kind: 'ferriskey',
    version: '0.9.3',
    environment: 'production',
    offer: 'standard',
    status: 'successful',
    plane: PLANE.paris,
    ageDays: 61,
  }),
  row({
    id: 'dep_pixel_site',
    name: 'pixel-site',
    organisation: pixel,
    kind: 'ferriskey',
    version: '0.9.1',
    environment: 'production',
    offer: 'free',
    status: 'successful',
    plane: PLANE.paris,
    ageDays: 26,
    autoUpgrade: 'manual',
  }),

  row({
    id: 'dep_acme_staging',
    name: 'acme-staging',
    organisation: acme,
    kind: 'ferriskey',
    version: '0.9.2',
    environment: 'staging',
    offer: 'sandbox',
    status: 'upgrading',
    plane: PLANE.amsterdam,
    ageDays: 58,
  }),
  row({
    id: 'dep_tessera_prod',
    name: 'tessera-prod',
    organisation: tessera,
    kind: 'ferriskey',
    version: '0.9.2',
    environment: 'production',
    offer: 'scale',
    status: 'successful',
    plane: PLANE.amsterdam,
    ageDays: 88,
  }),
  row({
    id: 'dep_tessera_dev',
    name: 'tessera-dev',
    organisation: tessera,
    kind: 'ferriskey',
    version: '0.9.3',
    environment: 'development',
    offer: 'sandbox',
    status: 'maintenance',
    plane: PLANE.amsterdam,
    ageDays: 80,
  }),
  row({
    id: 'dep_orbital_mail',
    name: 'orbital-mail',
    organisation: orbital,
    kind: 'ferriskey',
    version: '0.9.2',
    environment: 'production',
    offer: 'standard',
    status: 'stopped',
    plane: PLANE.amsterdam,
    ageDays: 190,
  }),

  row({
    id: 'dep_lumen_prod',
    name: 'lumen-prod',
    organisation: lumen,
    kind: 'ferriskey',
    version: '0.9.3',
    environment: 'production',
    offer: 'scale',
    status: 'successful',
    plane: PLANE.frankfurt,
    ageDays: 120,
  }),
  row({
    id: 'dep_lumen_staging',
    name: 'lumen-staging',
    organisation: lumen,
    kind: 'ferriskey',
    version: '0.10.0',
    environment: 'staging',
    offer: 'standard',
    status: 'successful',
    plane: PLANE.frankfurt,
    ageDays: 40,
    autoUpgrade: 'patch_and_minor',
  }),
  row({
    id: 'dep_lumen_clinics',
    name: 'lumen-clinics',
    organisation: lumen,
    kind: 'keycloak',
    version: '26.0.7',
    environment: 'production',
    offer: 'scale',
    status: 'successful',
    plane: PLANE.frankfurt,
    ageDays: 104,
    autoUpgrade: 'manual',
  }),
  row({
    id: 'dep_acme_demo',
    name: 'acme-demo',
    organisation: acme,
    kind: 'ferriskey',
    version: '0.9.3',
    environment: 'development',
    offer: 'sandbox',
    status: 'successful',
    plane: PLANE.frankfurt,
    ageDays: 12,
  }),

  row({
    id: 'dep_nw_customers',
    name: 'nw-customers',
    organisation: northwind,
    kind: 'ferriskey',
    version: '0.9.2',
    environment: 'production',
    offer: 'scale',
    status: 'successful',
    plane: PLANE.northwind,
    ageDays: 13,
    autoUpgrade: 'manual',
  }),
  row({
    id: 'dep_nw_employees',
    name: 'nw-employees',
    organisation: northwind,
    kind: 'keycloak',
    version: '26.2.1',
    environment: 'production',
    offer: 'scale',
    status: 'successful',
    plane: PLANE.northwind,
    ageDays: 13,
    autoUpgrade: 'manual',
  }),
  row({
    id: 'dep_nw_partners',
    name: 'nw-partners',
    organisation: northwind,
    kind: 'ferriskey',
    version: '0.9.0',
    environment: 'production',
    offer: 'scale',
    status: 'upgrade_required',
    plane: PLANE.northwind,
    ageDays: 12,
    autoUpgrade: 'manual',
  }),
  row({
    id: 'dep_nw_staging',
    name: 'nw-staging',
    organisation: northwind,
    kind: 'ferriskey',
    version: '0.9.3',
    environment: 'staging',
    offer: 'standard',
    status: 'successful',
    plane: PLANE.northwind,
    ageDays: 12,
  }),
  row({
    id: 'dep_nw_dev',
    name: 'nw-dev',
    organisation: northwind,
    kind: 'ferriskey',
    version: '0.9.3',
    environment: 'development',
    offer: 'sandbox',
    status: 'successful',
    plane: PLANE.northwind,
    ageDays: 11,
  }),

  row({
    id: WARSAW_DEPLOYMENT,
    name: 'lumen-byoc',
    organisation: lumen,
    kind: 'ferriskey',
    version: '0.9.3',
    environment: 'production',
    offer: 'private',
    status: 'in_progress',
    plane: PLANE.warsaw,
    ageDays: 2,
    distribution: warsawDistribution,
  }),
]
