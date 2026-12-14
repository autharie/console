import { describe, expect, it } from 'vitest'

import { isOlderVersion } from './version'

describe('isOlderVersion', () => {
  it('compares major, minor and patch numerically', () => {
    expect(isOlderVersion('0.11.0', '0.12.0')).toBe(true)
    expect(isOlderVersion('0.9.2', '0.12.0')).toBe(true)
    expect(isOlderVersion('0.11.9', '0.12.0')).toBe(true)
    expect(isOlderVersion('0.12.0', '0.12.0')).toBe(false)
    expect(isOlderVersion('0.12.1', '0.12.0')).toBe(false)
    expect(isOlderVersion('0.100.0', '0.12.0')).toBe(false)
    expect(isOlderVersion('1.0.0', '0.12.0')).toBe(false)
  })

  it('accepts a v prefix, a suffix and missing parts', () => {
    expect(isOlderVersion('v0.11.0', '0.12.0')).toBe(true)
    expect(isOlderVersion('0.12.0-rc1', '0.12.0')).toBe(false)
    expect(isOlderVersion('0.11', '0.12.0')).toBe(true)
  })

  it('treats an unknown version as not older', () => {
    expect(isOlderVersion(undefined, '0.12.0')).toBe(false)
    expect(isOlderVersion(null, '0.12.0')).toBe(false)
    expect(isOlderVersion('', '0.12.0')).toBe(false)
    expect(isOlderVersion('latest', '0.12.0')).toBe(false)
  })
})
