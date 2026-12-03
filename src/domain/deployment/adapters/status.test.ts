import { describe, expect, it } from 'vitest'

import { detailPollMs, isInTransition, isStopped } from './status'

describe('status', () => {
  it('knows stopped and transitional statuses', () => {
    expect(isStopped('stopped')).toBe(true)
    expect(isStopped('successful')).toBe(false)
    expect(isInTransition('in_progress')).toBe(true)
    expect(isInTransition('deleting')).toBe(true)
    expect(isInTransition('successful')).toBe(false)
    expect(isInTransition(undefined)).toBe(false)
  })

  it('polls while a deployment moves and stops once it is terminal', () => {
    expect(detailPollMs('in_progress')).toBe(3000)
    expect(detailPollMs('upgrading')).toBe(10_000)
    expect(detailPollMs('successful')).toBe(false)
    expect(detailPollMs('stopped')).toBe(false)
    expect(detailPollMs('failed')).toBe(false)
    expect(detailPollMs(undefined)).toBe(false)
  })
})
