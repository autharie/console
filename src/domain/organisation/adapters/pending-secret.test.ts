import { describe, expect, it, vi } from 'vitest'

import { holdSecret, onUnseenSecret, takeSecret, watchSecrets } from './pending-secret'

describe('pending secret', () => {
  it('is taken once, for its organisation only', () => {
    holdSecret('org-a', 'aut_x')
    expect(takeSecret('org-b')).toBeUndefined()
    expect(takeSecret('org-a')).toBe('aut_x')
    expect(takeSecret('org-a')).toBeUndefined()
  })

  it('reopens the sheet when nobody is watching', () => {
    const open = vi.fn()
    onUnseenSecret(open)
    holdSecret('org-a', 'aut_y')
    expect(open).toHaveBeenCalledTimes(1)
    takeSecret('org-a')
  })

  it('does not reopen while a sheet is watching', () => {
    const open = vi.fn()
    onUnseenSecret(open)
    const stop = watchSecrets()
    holdSecret('org-a', 'aut_z')
    expect(open).not.toHaveBeenCalled()
    stop()
    takeSecret('org-a')
  })
})
