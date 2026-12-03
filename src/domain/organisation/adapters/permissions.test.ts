import { describe, expect, it } from 'vitest'

import { ORG_PERMISSIONS } from '../data/org-fixtures'
import { PERM, PERMISSION_BITS, can, labelsOfMask, maskOfLabels } from './permissions'

describe('permission bit map', () => {
  it('covers every label offered by the role sheet', () => {
    expect(PERMISSION_BITS.map((p) => p.label)).toEqual(ORG_PERMISSIONS)
  })

  it('maps labels to the bits of the API bitmask', () => {
    expect(maskOfLabels(['View deployments'])).toBe(0b101n)
    expect(maskOfLabels(['View and manage billing'])).toBe((1n << 12n) | (1n << 13n))
    expect(maskOfLabels([])).toBe(0n)
  })

  it('round-trips labels through a mask', () => {
    const labels = ['View deployments', 'Manage members and roles', 'View and manage billing']
    expect(labelsOfMask(maskOfLabels(labels))).toEqual(labels)
  })

  it('maps logs and backups bits and keeps identities apart from operations', () => {
    expect(maskOfLabels(['Operate deployments'])).toBe(
      (1n << 14n) | (1n << 15n) | (1n << 16n) | (1n << 17n)
    )
    expect(maskOfLabels(['Manage identities'])).toBe(PERM.manageInstances)
    expect(labelsOfMask(PERM.manageInstances)).toEqual(['Manage identities'])
  })

  it('round-trips every subset of labels losslessly', () => {
    const labels = PERMISSION_BITS.map((p) => p.label)
    for (let subset = 0; subset < 1 << labels.length; subset += 1) {
      const chosen = labels.filter((_, i) => subset & (1 << i))
      expect(labelsOfMask(maskOfLabels(chosen))).toEqual(chosen)
    }
  })

  it('grants a label only when every bit is set', () => {
    expect(labelsOfMask(1n)).toEqual([])
    expect(labelsOfMask(0b101n)).toEqual(['View deployments'])
  })

  it('treats administrator as holding every bit and unknown masks as allowed', () => {
    expect(can(1n << 63n, PERM.kickMembers)).toBe(true)
    expect(can(0n, PERM.kickMembers)).toBe(false)
    expect(can(PERM.kickMembers, PERM.kickMembers)).toBe(true)
    expect(can(undefined, PERM.kickMembers)).toBe(true)
  })
})
