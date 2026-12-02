import type { Schemas } from '@/api/api.client'
import { DEPLOYMENTS } from '@/data/fixtures'
import { FEATURED_DEPLOYMENT_ID, OWNER_ID } from '@/data/ids'
import { DAY, HOUR, ago } from './clock'

type Placement = Pick<
  Schemas.Deployment,
  'version' | 'environment' | 'offer' | 'auto_upgrade' | 'maintenance_window' | 'topology'
>

const PLACEMENT: Record<string, Placement> = {
  [FEATURED_DEPLOYMENT_ID]: {
    version: '0.9.2',
    environment: 'production',
    offer: 'standard',
    auto_upgrade: 'patch',
    maintenance_window: { day: 'sun', start: '03:00', duration: 120, timezone: 'Europe/Paris' },
    topology: { database_instances: 2, replicas: 2 },
  },
  dep_auth_staging: {
    version: '0.9.3',
    environment: 'staging',
    offer: 'sandbox',
    auto_upgrade: 'patch_and_minor',
    maintenance_window: { day: 'tue', start: '02:00', duration: 240, timezone: 'UTC' },
    topology: { database_instances: 1, replicas: 1 },
  },
  dep_legacy_sso: {
    version: '24.0.5',
    environment: 'production',
    offer: 'scale',
    auto_upgrade: 'manual',
    maintenance_window: null,
    topology: { database_instances: 2, replicas: 3 },
  },
  dep_sandbox_test: {
    version: '0.9.1',
    environment: 'development',
    offer: 'free',
    auto_upgrade: 'manual',
    maintenance_window: null,
    topology: { database_instances: 1, replicas: 1 },
  },
}

/** `DEPLOYMENTS` carries what the list needs; the settings screens read the rest of the record. */
export function deploymentFor(deploymentId: string): Schemas.Deployment {
  const base = DEPLOYMENTS.find((entry) => entry.id === deploymentId) ?? DEPLOYMENTS[0]
  const placement = PLACEMENT[base.id] ?? PLACEMENT[FEATURED_DEPLOYMENT_ID]

  return {
    ...base,
    ...placement,
    created_by: OWNER_ID,
    distribution: 'shared',
    iam_settings: {},
    log_shipping_enabled: true,
    network_access: { kind: 'open' },
    updated_at: ago(2 * HOUR),
  }
}

/** What a deployment's version page is told about the catalogue. */
export function releasesFor(deploymentId: string): Schemas.ReleaseAvailability[] {
  const release = (
    kind: Schemas.DeploymentKind,
    version: string,
    entry: Partial<Schemas.ReleaseAvailability> &
      Pick<Schemas.ReleaseAvailability, 'eligible' | 'notes'>
  ): Schemas.ReleaseAvailability => ({
    id: { kind, version },
    status: 'available',
    risk: 'none',
    created_at: ago(5 * DAY),
    updated_at: ago(5 * DAY),
    steps_through: [],
    rollout: { percentage: 100, pilot_organisations: [] },
    ...entry,
  })

  switch (deploymentId) {
    case FEATURED_DEPLOYMENT_ID:
      return [
        release('ferriskey', '0.9.3', {
          eligible: true,
          notes:
            'Fixes\n- The token endpoint answers about 30% faster under load.\n- Refresh tokens are no longer rotated twice when two tabs race.\n- The admin API no longer lists disabled clients in the default search.\n\nNothing to do on your side.',
        }),
        release('ferriskey', '0.10.0', {
          eligible: false,
          reason: { kind: 'outside_rollout' },
          risk: 'config',
          rollout: { percentage: 20, pilot_organisations: [] },
          notes: 'New: organisation-level MCP access, webhook retries with backoff.',
        }),
      ]
    case 'dep_auth_staging':
      return [
        release('ferriskey', '0.10.0', {
          eligible: true,
          risk: 'config',
          notes:
            'New\n- Webhooks retry with backoff and keep a delivery record.\n- Agents can reach the realm over MCP.\n\nConfig\n- The `cors.origins` setting is now a list; a single string is still read but logged as deprecated.',
        }),
        release('ferriskey', '1.0.0', {
          eligible: true,
          risk: 'breaking',
          steps_through: ['0.10.0'],
          notes:
            'FerrisKey 1.0\n- The legacy `/auth` prefix is gone; clients must use `/realms/...`.\n- Sessions created before the upgrade are signed out once.\n\nRead the migration guide before approving.',
        }),
      ]
    case 'dep_sandbox_test':
      return [
        release('ferriskey', '0.9.3', {
          eligible: false,
          reason: { kind: 'operator_too_old', minimum: '0.9.0', dataplane: '0.8.4' },
          notes: 'Fixes and a faster token endpoint.',
        }),
      ]
    default:
      return []
  }
}

/** The versions an upgrade to `target` goes through, the last one included. */
export function stepsFor(releases: Schemas.ReleaseAvailability[], target: string): string[] {
  const release = releases.find((entry) => entry.id.version === target)
  return [...(release?.steps_through ?? []), target]
}
