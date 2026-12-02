import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Schemas } from '@/api/api.client'
import type { ScheduleRequest } from '@/domain/backups/schedule'
import { backupsDb } from './mock/backups.db'
import { respond } from './mock/respond'

const PRETEND_MS = 900

export const backupKeys = {
  detail: (deploymentId: string, openedAt: number) => ['backups', deploymentId, openedAt] as const,
  deployment: (deploymentId: string) => ['backups', deploymentId] as const,
}

function scheduleFrom(
  request: ScheduleRequest,
  current: Schemas.BackupSchedule
): Schemas.BackupSchedule {
  return {
    ...current,
    cadence:
      request.every === 'weekly'
        ? { every: 'weekly', at: request.at, day: request.day ?? 'Sun' }
        : { every: 'daily', at: request.at },
    retention: { keep_last: request.keep_last, keep_for_days: request.keep_for_days },
    enabled: request.enabled,
    updated_at: new Date().toISOString(),
  }
}

export const useGetBackups = (deploymentId: string | undefined, openedAt: number) =>
  useQuery({
    queryKey: backupKeys.detail(deploymentId ?? '', openedAt),
    queryFn: () => {
      const id = deploymentId ?? ''
      const fixture = backupsDb.fixtureFor(id, openedAt)
      return respond({ ...fixture, schedule: backupsDb.schedules.get(id) ?? fixture.schedule })
    },
    enabled: deploymentId !== undefined,
  })

export const useSaveBackupSchedule = (deploymentId: string | undefined, openedAt: number) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: ScheduleRequest) => {
      const id = deploymentId ?? ''
      const current = backupsDb.schedules.get(id) ?? backupsDb.fixtureFor(id, openedAt).schedule
      const next = scheduleFrom(request, current)
      backupsDb.schedules.set(id, next)
      return respond(next, PRETEND_MS)
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: backupKeys.deployment(deploymentId ?? '') }),
  })
}

export const useRestoreBackup = () =>
  useMutation({ mutationFn: async () => respond(null, PRETEND_MS) })

export const useCutoverDeployment = () =>
  useMutation({ mutationFn: async () => respond(null, PRETEND_MS) })
