import { describe, expect, it } from 'vitest'

import { buildsItsCluster, hostingLabel, hostingOf } from './hosting'

describe('hosting of an offer profile', () => {
  it('reads a dedicated cluster for starter and a shared one for free and launch', () => {
    expect(hostingLabel('starter')).toBe('Dedicated cluster')
    expect(hostingLabel('free')).toBe('Shared cluster')
    expect(hostingLabel('launch')).toBe('Shared cluster')
  })

  it('keeps the retired private profile dedicated and the other retired ones shared', () => {
    expect(hostingOf('private')).toBe('dedicated')
    expect(hostingOf('sandbox')).toBe('shared')
    expect(hostingOf('standard')).toBe('shared')
    expect(hostingOf('scale')).toBe('shared')
  })

  it('says only starter has its cluster built by the platform', () => {
    expect(buildsItsCluster('starter')).toBe(true)
    expect(buildsItsCluster('private')).toBe(false)
    expect(buildsItsCluster('launch')).toBe(false)
  })
})
