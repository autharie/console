import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import {
  canRestore,
  dumpDateLabel,
  dumpRestoreConfirm,
  dumpRows,
  restoreBlockedReason,
  restoreStatusLine,
  sectionsOf,
} from './dumps'

const restore = (
  status: Schemas.DumpRestoreStatus,
  extra: Partial<Schemas.DumpRestore> = {}
): Schemas.DumpRestore => ({
  id: 'r1',
  dump: '20261020T023117Z',
  status,
  requested_at: '2026-10-21T10:00:00Z',
  ...extra,
})

describe('dumps', () => {
  it('builds rows in the given order', () => {
    const rows = dumpRows([
      { name: '20261020T023117Z', taken_at: '2026-10-20T02:31:17Z', size_bytes: 432_013_312 },
      { name: '20261019T023100Z', taken_at: '2026-10-19T02:31:00Z', size_bytes: 512 },
    ])
    expect(rows.map((r) => r.name)).toEqual(['20261020T023117Z', '20261019T023100Z'])
    expect(rows[0]).toEqual({ name: '20261020T023117Z', taken: 'Oct 20, 04:31', size: '412 MB' })
    expect(rows[1]?.size).toBe('512 B')
  })

  it('reads the date of a dump name', () => {
    expect(dumpDateLabel('20261020T023117Z')).toBe('Oct 20, 04:31')
    expect(dumpDateLabel('odd')).toBe('odd')
  })

  it('words the status of the latest restore', () => {
    const now = Date.parse('2026-10-21T10:30:00Z')
    expect(restoreStatusLine(null, now)).toBeNull()
    expect(restoreStatusLine(restore('requested'), now)).toEqual({
      tone: 'in',
      text: 'Restoring the dump of Oct 20, 04:31…',
    })
    expect(
      restoreStatusLine(restore('succeeded', { finished_at: '2026-10-21T10:10:00Z' }), now)
    ).toEqual({ tone: 'ok', text: 'Restored from the dump of Oct 20, 04:31, 20 min ago' })
    expect(restoreStatusLine(restore('failed', { reason: 'disk full' }), now)).toEqual({
      tone: 'er',
      text: 'The restore of Oct 20, 04:31 failed: disk full',
    })
    expect(restoreStatusLine(restore('failed'), now)?.text).toBe(
      'The restore of Oct 20, 04:31 failed'
    )
  })

  it('allows a restore only on a running deployment with none in flight', () => {
    const cases: Array<[Schemas.DeploymentStatus, Schemas.DumpRestore | null, boolean]> = [
      ['successful', null, true],
      ['successful', restore('requested'), false],
      ['successful', restore('succeeded'), true],
      ['successful', restore('failed'), true],
      ['stopped', null, false],
      ['stopped', restore('requested'), false],
      ['stopped', restore('succeeded'), false],
      ['stopped', restore('failed'), false],
    ]
    for (const [status, last, expected] of cases) {
      expect(canRestore(status, last)).toBe(expected)
      expect(restoreBlockedReason(status, last) === null).toBe(expected)
    }
    expect(canRestore(undefined, null)).toBe(false)
  })

  it('asks to type the deployment name and marks the restore dangerous', () => {
    const options = dumpRestoreConfirm('acme', '20261020T023117Z', () => undefined)
    expect(options.typeToConfirm).toBe('acme')
    expect(options.danger).toBe(true)
    expect(options.confirmLabel).toBe('Restore')
    expect(options.title).toBe('Restore the dump of Oct 20, 04:31?')
  })

  it('selects the dumps section for a free deployment only', () => {
    expect(sectionsOf('free')).toBe('dumps')
    expect(sectionsOf('standard')).toBe('archives')
    expect(sectionsOf('sandbox')).toBe('archives')
    expect(sectionsOf(null)).toBe('archives')
    expect(sectionsOf(undefined)).toBe('archives')
  })
})
