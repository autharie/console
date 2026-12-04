import { describe, expect, it } from 'vitest'

import { acceptFailure, tokenFromHash } from './accept'

describe('tokenFromHash', () => {
  it('reads the token with or without the leading hash', () => {
    expect(tokenFromHash('#token=abc')).toBe('abc')
    expect(tokenFromHash('token=abc')).toBe('abc')
  })

  it('decodes url-encoded values', () => {
    expect(tokenFromHash('#token=a%2Bb%20c')).toBe('a+b c')
  })

  it('ignores other keys', () => {
    expect(tokenFromHash('#x=1&token=abc')).toBe('abc')
  })

  it.each(['', '#', '#token=', '#other=1', '#token'])('returns null for %j', (hash) => {
    expect(tokenFromHash(hash)).toBeNull()
  })
})

describe('acceptFailure', () => {
  it('maps each status to a title and keeps the API message', () => {
    expect(acceptFailure(403, 'wrong address')).toEqual({
      title: 'This invitation is for another address',
      message: 'wrong address',
    })
    expect(acceptFailure(404, 'no such invitation')).toEqual({
      title: 'Invitation not found',
      message: 'no such invitation',
    })
    expect(acceptFailure(409, 'expired')).toEqual({
      title: 'Invitation no longer valid',
      message: 'expired',
    })
  })

  it('falls back for other statuses', () => {
    expect(acceptFailure(500, 'boom').title).toBe('Could not accept the invitation')
  })
})
