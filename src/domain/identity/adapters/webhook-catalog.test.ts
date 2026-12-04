import { describe, expect, it } from 'vitest'

import { groupEvents, isRealmAllowed } from './webhook-catalog'

describe('groupEvents', () => {
  it('groups names by group in first-seen order', () => {
    const groups = groupEvents([
      { group: 'user', name: 'user.created' },
      { group: 'login', name: 'login.failed' },
      { group: 'user', name: 'user.deleted' },
    ])
    expect(groups).toEqual([
      { group: 'user', names: ['user.created', 'user.deleted'] },
      { group: 'login', names: ['login.failed'] },
    ])
  })

  it('returns no group for an empty catalogue', () => {
    expect(groupEvents([])).toEqual([])
  })
})

describe('isRealmAllowed', () => {
  it('accepts a listed realm', () => {
    expect(isRealmAllowed(['a', 'b'], 'b')).toBe(true)
  })

  it('rejects an unlisted realm', () => {
    expect(isRealmAllowed(['a'], 'b')).toBe(false)
  })

  it('rejects an unknown realm name', () => {
    expect(isRealmAllowed(['a'], undefined)).toBe(false)
  })
})
