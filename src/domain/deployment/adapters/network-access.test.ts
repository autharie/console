import { describe, expect, it } from 'vitest'

import {
  addRange,
  cidrsOf,
  isCidrV4,
  isOpen,
  rangesOf,
  removeRange,
  removesLastRange,
} from './network-access'

describe('network access', () => {
  it('reads open as an empty list', () => {
    expect(rangesOf({ kind: 'open' })).toEqual([])
    expect(isOpen({ kind: 'open' })).toBe(true)
    expect(isOpen({ kind: 'restricted', allowed: ['10.0.0.0/8'] })).toBe(false)
  })

  it('uses the range as id and a label from the overlay', () => {
    expect(
      cidrsOf(
        { kind: 'restricted', allowed: ['10.0.0.0/8', '1.2.3.4/32'] },
        { '10.0.0.0/8': 'Office' }
      )
    ).toEqual([
      { id: '10.0.0.0/8', range: '10.0.0.0/8', label: 'Office' },
      { id: '1.2.3.4/32', range: '1.2.3.4/32', label: '—' },
    ])
  })

  it('replaces the whole list from the latest one', () => {
    expect(addRange(['a'], 'b')).toEqual(['a', 'b'])
    expect(addRange(['a'], 'a')).toEqual(['a'])
    expect(removeRange(['a', 'b'], 'a')).toEqual(['b'])
    expect(removeRange(['a'], 'a')).toEqual([])
  })

  it('flags the removal of the last range', () => {
    expect(removesLastRange(['a'], 'a')).toBe(true)
    expect(removesLastRange(['a', 'b'], 'a')).toBe(false)
    expect(removesLastRange(['a'], 'b')).toBe(false)
  })

  it('validates IPv4 CIDR', () => {
    expect(isCidrV4('203.0.113.0/24')).toBe(true)
    expect(isCidrV4('256.0.0.1/24')).toBe(false)
    expect(isCidrV4('10.0.0.0/33')).toBe(false)
    expect(isCidrV4('10.0.0.0')).toBe(false)
  })
})
