import type { Schemas } from '@/api/api.client'
import { FEATURED_DEPLOYMENT_ID, ORGANISATION_ID } from '@/data/ids'
import { DAY, HOUR, SECOND, between, fingerprintOf, seeded } from './seeded'

export interface BackupsFixture {
  schedule: Schemas.BackupSchedule
  backups: Schemas.Backup[]
  /** What the restore drills have proven, as the deployment itself carries it. */
  lastVerifiedRestoreAt: string | null
  lastRestoreDrillSeconds: number | null
}

const startOfDay = (time: number) => Math.floor(time / DAY) * DAY

function scheduleOf(
  deploymentId: string,
  now: number,
  fields: Pick<Schemas.BackupSchedule, 'cadence' | 'enabled' | 'retention'>,
  changedDaysAgo: number
): Schemas.BackupSchedule {
  return {
    deployment_id: deploymentId,
    organisation_id: ORGANISATION_ID,
    method: 'logical',
    zone: 'Europe/Paris',
    created_at: new Date(now - 30 * DAY).toISOString(),
    updated_at: new Date(now - changedDaysAgo * DAY).toISOString(),
    ...fields,
  }
}

function archive(
  deploymentId: string,
  namespace: string,
  kind: Schemas.DeploymentKind,
  version: string,
  finishedAt: number,
  tookSeconds: number,
  sizeMiB: number,
  sealed: boolean
): Schemas.Backup {
  const stamp = new Date(finishedAt).toISOString().slice(0, 19).replace(/[:]/g, '-')

  return {
    id: `bkp_${fingerprintOf(`${namespace}${stamp}`).slice(0, 12)}`,
    deployment_id: deploymentId,
    organisation_id: ORGANISATION_ID,
    location: `s3://autharie-backups/${namespace}/${stamp}Z.dump.zst`,
    method: 'logical',
    postgres_major: 16,
    release: { kind, version },
    server_name: `${namespace}-1`,
    size_bytes: Math.round(sizeMiB * 1024 * 1024),
    started_at: new Date(finishedAt - tookSeconds * SECOND).toISOString(),
    finished_at: new Date(finishedAt).toISOString(),
    protection: sealed
      ? { kind: 'envelope', name: 'backup-archive-key', provider: 'scaleway-kms', version: 3 }
      : { kind: 'store_managed' },
  }
}

function featured(now: number): BackupsFixture {
  const random = seeded(4242)
  const namespace = 'iam-7f3c2a'
  const days = 14

  const backups = Array.from({ length: days }, (_, ago) => {
    // 02:00 in Paris is 00:00 UTC until the clocks change: the dump starts then and takes a minute or so.
    const tookSeconds = Math.round(between(random, 38, 96))
    const finishedAt =
      startOfDay(now) - ago * DAY + between(random, 2, 20) * SECOND + tookSeconds * SECOND
    if (finishedAt > now) return null

    return archive(
      FEATURED_DEPLOYMENT_ID,
      namespace,
      'ferriskey',
      // The upgrade to 0.9.2 was two days ago.
      now - finishedAt > 2 * DAY ? '0.9.1' : '0.9.2',
      finishedAt,
      tookSeconds,
      150 + (days - ago) * 1.4 + between(random, -3, 3),
      // Archives older than ten days predate the envelope key.
      ago < 10
    )
  }).filter((backup): backup is Schemas.Backup => backup !== null)

  return {
    schedule: scheduleOf(
      FEATURED_DEPLOYMENT_ID,
      now,
      {
        cadence: { every: 'daily', at: '02:00:00' },
        enabled: true,
        retention: { keep_last: 7, keep_for_days: 14 },
      },
      6
    ),
    backups,
    lastVerifiedRestoreAt: new Date(now - 3 * DAY - 4 * HOUR).toISOString(),
    lastRestoreDrillSeconds: 214,
  }
}

function justCreated(deploymentId: string, now: number): BackupsFixture {
  return {
    schedule: scheduleOf(
      deploymentId,
      now,
      {
        cadence: { every: 'daily', at: '03:30:00' },
        enabled: true,
        retention: { keep_last: 3, keep_for_days: 7 },
      },
      0
    ),
    backups: [],
    lastVerifiedRestoreAt: null,
    lastRestoreDrillSeconds: null,
  }
}

function stopped(deploymentId: string, now: number): BackupsFixture {
  return {
    schedule: scheduleOf(
      deploymentId,
      now,
      {
        cadence: { every: 'weekly', at: '04:00:00', day: 'Sun' },
        enabled: false,
        retention: { keep_last: 3, keep_for_days: 30 },
      },
      35
    ),
    backups: [49, 42, 35].map((ago, index) =>
      archive(
        deploymentId,
        'legacy-sso-2d77f1',
        'keycloak',
        '26.0.5',
        now - ago * DAY,
        Math.round(200 + index * 17),
        612 + index * 9,
        false
      )
    ),
    lastVerifiedRestoreAt: null,
    lastRestoreDrillSeconds: null,
  }
}

function never(deploymentId: string, now: number): BackupsFixture {
  return {
    ...justCreated(deploymentId, now),
    schedule: scheduleOf(
      deploymentId,
      now,
      {
        cadence: { every: 'daily', at: '03:30:00' },
        enabled: false,
        retention: { keep_last: 3, keep_for_days: 7 },
      },
      2
    ),
  }
}

/** Each fixture deployment shows a different state of the same screen. */
export function backupsFor(deploymentId: string, now: number): BackupsFixture {
  switch (deploymentId) {
    case 'dep_auth_staging':
      return justCreated(deploymentId, now)
    case 'dep_legacy_sso':
      return stopped(deploymentId, now)
    case 'dep_sandbox_test':
      return never(deploymentId, now)
    default:
      return featured(now)
  }
}
