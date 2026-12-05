import { describe, expect, it } from 'vitest'

import { isRealmName } from '../lib/text'
import { parseRealmCreated } from './iam-result'

describe('R11 realms.create answer parsing', () => {
  it('reads name and id', () => {
    expect(parseRealmCreated({ name: 'partners', id: 'abc' })).toEqual({
      name: 'partners',
      id: 'abc',
    })
  })

  it('rejects a malformed answer', () => {
    expect(() => parseRealmCreated({ name: 'partners' })).toThrow()
    expect(() => parseRealmCreated(null)).toThrow()
  })
})

describe('R11 realm name rule matches the API (63 characters at most)', () => {
  it('accepts lowercase letters, digits and dashes up to 63 characters', () => {
    expect(isRealmName('partners-2')).toBe(true)
    expect(isRealmName('a'.repeat(63))).toBe(true)
  })

  it('rejects empty, too long or invalid names', () => {
    expect(isRealmName('')).toBe(false)
    expect(isRealmName('a'.repeat(64))).toBe(false)
    expect(isRealmName('Part ners')).toBe(false)
    expect(isRealmName('a_b')).toBe(false)
  })
})
