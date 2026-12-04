import { describe, expect, it } from 'vitest'

import type { Deployment } from '@/domain/shared/types'

import { buildAttention, isOutdated, isOverQuota, needsAttention, quotaRatio } from './org-math'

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
