import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { compareVersions, isBehind, latestVersion } from './release'

const release = (version: string, status: Schemas.ReleaseStatus) =>
  ({ id: { kind: 'ferriskey', version }, status }) as Schemas.Release

describe('release adapter', () => {
  it('compares versions numerically', () => {
    expect(compareVersions('0.9.10', '0.9.2')).toBeGreaterThan(0)
    expect(compareVersions('1.0.0', '1.0')).toBe(0)
  })

  it('picks the highest available release', () => {
    expect(
      latestVersion([
        release('0.9.1', 'available'),
        release('0.9.10', 'available'),
        release('1.0.0', 'upcoming'),
        release('0.9.11', 'withdrawn'),
      ])
    ).toBe('0.9.10')
    expect(latestVersion([])).toBeNull()
  })

  it('flags a deployment behind the latest release', () => {
    expect(isBehind('0.9.1', '0.9.2')).toBe(true)
    expect(isBehind('0.9.2', '0.9.2')).toBe(false)
    expect(isBehind('0.9.1', null)).toBe(false)
    expect(isBehind('—', '0.9.2')).toBe(false)
  })
})
