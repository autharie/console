import { describe, expect, it } from 'vitest'

import { isVersion } from './version'

describe('versions', () => {
  it('accepts exact versions only', () => {
    expect(isVersion('26.0.1')).toBe(true)
    expect(isVersion('latest')).toBe(false)
    expect(isVersion('26.0')).toBe(false)
    expect(isVersion('26.0.x')).toBe(false)
  })
})
