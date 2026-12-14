import { describe, expect, it } from 'vitest'

import { createNode, HEADING_SIZES, headingSizeFor } from './create-node'

describe('heading size', () => {
  it('gives each level its size', () => {
    expect([1, 2, 3, 4].map(headingSizeFor)).toEqual([30, 24, 20, 17])
    expect(HEADING_SIZES[3]).toBe(20)
  })

  it('falls back to the default level size', () => {
    expect(headingSizeFor(9)).toBe(24)
  })

  it('creates a heading with its size', () => {
    expect(createNode('heading').p).toMatchObject({ level: 2, fs: 24 })
  })
})
