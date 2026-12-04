import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import {
  durationText,
  formatSize,
  keepDaysOf,
  lastSnapshotText,
  PENDING_SNAPSHOT_ID,
  recoveriesOf,
  restoreTestText,
  scheduleOf,
  scheduleRequest,
  snapshotRows,
  stampLabel,
} from './backups'

const backup = (id: string, startedAt: string, size = 432_013_312): Schemas.Backup =>
  ({
    id,
    started_at: startedAt,
    finished_at: startedAt,
    size_bytes: size,
  }) as Schemas.Backup

describe('backups', () => {
  it('formats sizes', () => {
    expect(formatSize(512)).toBe('512 B')
    expect(formatSize(432_013_312)).toBe('412 MB')
    expect(formatSize(1_610_612_736)).toBe('1.5 GB')
  })

  it('formats stamps in Paris time', () => {
    expect(stampLabel('2026-12-02T02:00:00Z')).toBe('Dec 2, 03:00')
    expect(stampLabel('2026-12-01T23:30:00Z')).toBe('Dec 2, 00:30')
  })

  it('marks a snapshot manual only near a request made by the console', () => {
    const rows = snapshotRows(
      [backup('a', '2026-12-02T09:00:30Z'), backup('b', '2026-12-02T02:00:00Z')],
      [Date.parse('2026-12-02T09:00:00Z')],
      null
    )
    expect(rows.map((r) => [r.id, r.kind, r.status, r.statusLabel])).toEqual([
      ['a', 'Manual', 'ok', 'Available'],
      ['b', 'Scheduled', 'ok', 'Available'],
    ])
  })

  it('shows a pending row until a newer backup arrives', () => {
    const asked = Date.parse('2026-12-02T10:00:00Z')
    const old = [backup('b', '2026-12-02T02:00:00Z')]
    const waiting = snapshotRows(old, [asked], asked)
    expect(waiting[0]).toMatchObject({ id: PENDING_SNAPSHOT_ID, status: 'in' })
    expect(waiting).toHaveLength(2)
    const arrived = snapshotRows([backup('c', '2026-12-02T10:00:20Z'), ...old], [asked], asked)
    expect(arrived.some((r) => r.id === PENDING_SNAPSHOT_ID)).toBe(false)
  })

  it('describes the last snapshot and restore test', () => {
    expect(lastSnapshotText([])).toBe('No snapshot yet')
    expect(lastSnapshotText([backup('a', '2026-12-02T02:00:00Z')])).toBe('Dec 2, 03:00 · 412 MB')
    expect(restoreTestText(null, null)).toBe('Not tested yet')
    expect(restoreTestText('2026-12-01T10:00:00Z', 240)).toBe('Dec 1 · passed in 4 min')
    expect(durationText(20)).toBe('20 s')
  })

  it('reads and writes the schedule', () => {
    const stored = {
      cadence: { every: 'weekly', at: '04:00', day: 'tue' },
      retention: { keep_last: 12, keep_for_days: 90 },
      zone: 'Europe/Paris',
    } as Schemas.BackupSchedule
    expect(scheduleOf(stored)).toEqual({
      frequency: 'Every week',
      at: '04:00',
      day: 'tue',
      retention: '90 days',
    })
    expect(
      scheduleRequest({ frequency: 'Every day', at: '03:00', retention: '30 days' }, stored)
    ).toEqual({
      every: 'daily',
      at: '03:00',
      day: null,
      zone: 'Europe/Paris',
      keep_last: 12,
      keep_for_days: 30,
      enabled: true,
    })
    expect(
      scheduleRequest(
        { frequency: 'Every week', at: '01:00', day: 'fri', retention: '7 days' },
        undefined
      )
    ).toMatchObject({ every: 'weekly', day: 'fri', keep_last: 7, keep_for_days: 7 })
    expect(keepDaysOf('nonsense')).toBe(30)
  })

  it('finds the recoveries of a deployment through its backups', () => {
    const deployments = [
      { id: 'd1', name: 'r1', restored_from: 'a', status: 'successful' },
      { id: 'd2', name: 'r2', restored_from: 'zzz', status: 'successful' },
      { id: 'd3', name: 'r3', restored_from: 'a', status: 'deleted' },
      { id: 'd4', name: 'plain', status: 'successful' },
    ] as Schemas.DeploymentView[]
    expect(recoveriesOf(deployments, [backup('a', '2026-12-02T02:00:00Z')])).toEqual([
      { id: 'd1', name: 'r1' },
    ])
  })

  it('keeps the pending row when the newest backup predates the request', () => {
    const asked = Date.parse('2026-12-02T10:00:00Z')
    const rows = snapshotRows([backup('b', '2026-12-02T09:59:30Z')], [asked], asked)
    expect(rows[0]).toMatchObject({ id: PENDING_SNAPSHOT_ID })
  })

  it('reads chrono casing and seconds, and writes what the handler parses', () => {
    const stored = {
      cadence: { every: 'weekly', at: '03:00:00', day: 'Sun' },
      retention: { keep_last: 7, keep_for_days: 30 },
      zone: 'Europe/Paris',
    } as Schemas.BackupSchedule
    expect(scheduleOf(stored)).toMatchObject({ at: '03:00', day: 'sun' })
    expect(
      scheduleRequest(
        { frequency: 'Every week', at: '03:00:00', day: 'Sun', retention: '30 days' },
        stored
      )
    ).toMatchObject({ at: '03:00', day: 'sun' })
  })
})
