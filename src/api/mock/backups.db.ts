import type { Schemas } from '@/api/api.client'
import { backupsFor, type BackupsFixture } from '@/data/observability/backups'

interface BackupsDb {
  schedules: Map<string, Schemas.BackupSchedule>
  fixtureFor: (deploymentId: string, now: number) => BackupsFixture
}

export const backupsDb: BackupsDb = {
  schedules: new Map(),
  fixtureFor: (deploymentId, now) => backupsFor(deploymentId, now),
}
