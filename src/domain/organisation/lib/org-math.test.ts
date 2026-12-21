import { describe, expect, it } from 'vitest'

import type { Deployment } from '@/domain/shared/types'

import {
  attentionFirst,
  buildAttention,
  deploymentsLayout,
  isOutdated,
  isOverQuota,
  needsAttention,
  quotaRatio,
  seatLayout,
} from './org-math'

const deployment = (patch: Partial<Deployment>): Deployment => ({
  id: 'd1',
  orgId: 'o1',
  name: 'acme-prod',
  status: 'ok',
  label: 'Running',
  region: '—',
  dataPlane: '—',
  plan: 'Standard',
  version: '0.9.1',
  mau: 0,
  maxMau: 0,
  realms: 0,
  updated: 'Dec 2',
  updatedBy: '—',
  ...patch,
})

describe('org math', () => {
  it('guards a zero quota', () => {
    expect(quotaRatio(deployment({ mau: 50, maxMau: 0 }))).toBe(0)
    expect(needsAttention(deployment({ mau: 50, maxMau: 0 }))).toBe(false)
    expect(isOverQuota(deployment({ mau: 50, maxMau: 0 }))).toBe(false)
    expect(needsAttention(deployment({ mau: 90, maxMau: 100 }))).toBe(true)
    expect(needsAttention(deployment({ status: 'wa' }))).toBe(true)
  })

  it('flags an unreachable deployment and lists it without a retry', () => {
    const down = deployment({
      id: 'd3',
      name: 'down',
      status: 'er',
      label: 'Unreachable',
      unreachableSince: '2026-03-02T10:07:00Z',
    })
    expect(needsAttention(down)).toBe(true)
    const items = buildAttention([down], null)
    expect(items).toEqual([
      {
        key: 'unreachable-d3',
        kind: 'er',
        title: 'down is not answering health checks',
        detail: 'No answer since Mar 2 10:07 UTC.',
        action: { type: 'none' },
      },
    ])
  })

  it('compares the version against the latest release', () => {
    expect(isOutdated(deployment({}), '0.9.2')).toBe(true)
    expect(isOutdated(deployment({}), '0.9.1')).toBe(false)
    expect(isOutdated(deployment({}), null)).toBe(false)
  })

  it('builds attention items from live data and no pilot copy', () => {
    const items = buildAttention(
      [
        deployment({}),
        deployment({ id: 'd2', name: 'broken', status: 'er', failure: 'no storage' }),
      ],
      '0.9.2'
    )
    expect(items.map((i) => i.key)).toEqual(['fail-d2', 'upgrade-d1'])
    expect(items[1].title).toBe('acme-prod runs 0.9.1, 0.9.2 is available')
    expect(buildAttention([deployment({ version: '0.9.2' })], '0.9.2')).toEqual([])
  })
})

describe('seatLayout', () => {
  it('shows every seat when they fit in three rows', () => {
    expect(seatLayout(3, 1, 10)).toEqual({ members: 3, pending: 1, free: 6, hidden: 0 })
  })

  it('collapses the rest into a counter past three rows', () => {
    expect(seatLayout(3, 0, 100)).toEqual({ members: 3, pending: 0, free: 26, hidden: 71 })
  })

  it('never hides members behind the counter when the org is over its limit', () => {
    const l = seatLayout(40, 0, 10)
    expect(l.members + l.pending + l.free + 1).toBe(30)
    expect(l.hidden).toBe(11)
  })

  it('shows cards under three deployments and a list from three', () => {
    expect(deploymentsLayout(0)).toBe('list')
    expect(deploymentsLayout(1)).toBe('cards')
    expect(deploymentsLayout(2)).toBe('cards')
    expect(deploymentsLayout(3)).toBe('list')
    expect(deploymentsLayout(12)).toBe('list')
  })

  it('puts the attention block first only when something needs attention', () => {
    expect(attentionFirst([])).toBe(false)
    expect(
      attentionFirst(
        buildAttention([deployment({ status: 'er', label: 'Failed', failure: 'x' })], null)
      )
    ).toBe(true)
  })
})
