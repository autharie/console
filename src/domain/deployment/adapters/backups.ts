import type { Schemas } from '@/api/api.client'

import type { BackupSchedule, Snapshot } from '../types'
import { normalizeDay, normalizeTime } from './upgrade'

const ZONE = 'Europe/Paris'

const STAMP = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: ZONE,
})

const DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: ZONE })

export const stampLabel = (iso: string): string => STAMP.format(new Date(iso))
export const dayLabel = (iso: string): string => DAY.format(new Date(iso))

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  const text =
    value >= 100 || Number.isInteger(value) ? String(Math.round(value)) : value.toFixed(1)
  return `${text} ${units[unit]}`
}

export const MANUAL_WINDOW_MS = 10 * 60_000

export function toSnapshot(
  backup: Schemas.Backup,
  manualRequests: ReadonlyArray<number>
): Snapshot {
  const started = Date.parse(backup.started_at)
  const manual = manualRequests.some(
    (at) => started >= at - 60_000 && started <= at + MANUAL_WINDOW_MS
  )
  return {
    id: backup.id,
    name: stampLabel(backup.started_at),
    size: formatSize(backup.size_bytes),
    kind: manual ? 'Manual' : 'Scheduled',
    status: 'ok',
    statusLabel: 'Available',
  }
}

export const hasSnapshotSince = (newest: number, requestedAt: number): boolean =>
  newest >= requestedAt

export const PENDING_SNAPSHOT_ID = 'pending'

export function snapshotRows(
  backups: ReadonlyArray<Schemas.Backup>,
  manualRequests: ReadonlyArray<number>,
  pendingSince: number | null
): Snapshot[] {
  const sorted = [...backups].sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at))
  const rows = sorted.map((b) => toSnapshot(b, manualRequests))
  const newest = sorted[0] ? Date.parse(sorted[0].started_at) : 0
  if (pendingSince === null || hasSnapshotSince(newest, pendingSince)) return rows
  return [
    {
      id: PENDING_SNAPSHOT_ID,
      name: stampLabel(new Date(pendingSince).toISOString()),
      size: '—',
      kind: 'Manual',
      status: 'in',
      statusLabel: 'In progress',
    },
    ...rows,
  ]
}

export const lastSnapshotText = (backups: ReadonlyArray<Schemas.Backup>): string => {
  const newest = [...backups].sort(
    (a, b) => Date.parse(b.finished_at) - Date.parse(a.finished_at)
  )[0]
  return newest
    ? `${stampLabel(newest.finished_at)} · ${formatSize(newest.size_bytes)}`
    : 'No snapshot yet'
}

export function restoreTestText(
  verifiedAt: string | null | undefined,
  seconds: number | null | undefined
): string {
  if (!verifiedAt) return 'Not tested yet'
  const took =
    seconds === null || seconds === undefined ? '' : ` · passed in ${durationText(seconds)}`
  return `${dayLabel(verifiedAt)}${took}`
}

export function durationText(seconds: number): string {
  if (seconds < 60) return `${Math.max(1, Math.round(seconds))} s`
  return `${Math.round(seconds / 60)} min`
}

export const DEFAULT_KEEP_LAST = 7

export const FREQUENCY_DAILY = 'Every day'
export const FREQUENCY_WEEKLY = 'Every week'

export const retentionLabel = (days: number) => `${days} days`

export function scheduleOf(schedule: Schemas.BackupSchedule): BackupSchedule {
  const cadence = schedule.cadence
  return {
    frequency: cadence.every === 'daily' ? FREQUENCY_DAILY : FREQUENCY_WEEKLY,
    at: normalizeTime(cadence.at),
    day: cadence.every === 'weekly' ? normalizeDay(cadence.day) : undefined,
    retention: retentionLabel(schedule.retention.keep_for_days),
  }
}

export const keepDaysOf = (retention: string): number => Number.parseInt(retention, 10) || 30

export function scheduleRequest(
  draft: BackupSchedule,
  current: Schemas.BackupSchedule | undefined
): Schemas.SetBackupScheduleRequest {
  const weekly = draft.frequency === FREQUENCY_WEEKLY
  return {
    every: weekly ? 'weekly' : 'daily',
    at: normalizeTime(draft.at),
    day: weekly ? normalizeDay(draft.day ?? 'mon') : null,
    zone: ZONE,
    keep_last: current?.retention.keep_last ?? DEFAULT_KEEP_LAST,
    keep_for_days: keepDaysOf(draft.retention),
    enabled: true,
  }
}

export type Recovery = { id: string; name: string }

export function recoveriesOf(
  deployments: ReadonlyArray<Schemas.DeploymentView>,
  backups: ReadonlyArray<Schemas.Backup>
): Recovery[] {
  const ids = new Set(backups.map((b) => b.id))
  return deployments
    .filter((d) => d.restored_from && ids.has(d.restored_from) && d.status !== 'deleted')
    .map((d) => ({ id: d.id, name: d.name }))
}
