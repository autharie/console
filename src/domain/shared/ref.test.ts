import { describe, expect, it } from 'vitest'

import { orgRef, refOf, scopedId } from './ref'

const UUID = '7c1d2f40-3a5b-4e8c-9b61-0a2f5d8e1c01'
const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

describe('orgRef', () => {
  it('is deterministic and prefixed', () => {
    expect(orgRef(UUID)).toBe(orgRef(UUID.toUpperCase()))
    expect(orgRef(UUID)).toMatch(/^org_[a-z2-7]{8}$/)
  })

  it('differs between ids', () => {
    expect(orgRef(UUID)).not.toBe(
      orgRef('7c1d2f40-3a5b-4e8c-9b61-0a2f5d8e1c02'.replace('7c1d', '8c1d'))
    )
  })

  it('uses the given prefix', () => {
    expect(refOf('evt', UUID)).toMatch(/^evt_[a-z2-7]{8}$/)
  })
})

describe('scopedId', () => {
  it('returns a v4 shaped uuid', () => {
    expect(scopedId(UUID, 'master')).toMatch(V4)
  })

  it('is stable', () => {
    expect(scopedId(UUID, 'master')).toBe(scopedId(UUID, 'master'))
  })

  it('depends on both inputs', () => {
    const other = '2b9e4a10-6d3c-4f7a-8e52-1c0b9a7d3e01'
    expect(scopedId(UUID, 'master')).not.toBe(scopedId(UUID, 'autharie'))
    expect(scopedId(UUID, 'master')).not.toBe(scopedId(other, 'master'))
  })
})
