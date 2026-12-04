import { describe, expect, it } from 'vitest'

import { parseReturnTo } from './return-to'

const ORIGIN = 'https://console.example.com'

describe('parseReturnTo', () => {
  it('keeps a same-origin path with query and hash', () => {
    expect(parseReturnTo('/orgs/1?tab=a#x', ORIGIN)).toBe('/orgs/1?tab=a#x')
    expect(parseReturnTo('/', ORIGIN)).toBe('/')
  })

  it.each([
    '/\\evil.com',
    '/%5Cevil.com',
    '/%5cevil.com',
    '//evil.com',
    '/\t/evil.com',
    '/%09/evil.com',
    '/%0d%0a/evil.com',
    '/%',
    'https://evil.com',
    'javascript:alert(1)',
    'evil.com',
    '',
    null,
    undefined,
  ])('rejects %s', (value) => {
    expect(parseReturnTo(value, ORIGIN)).toBeNull()
  })

  it('rejects the sign-in and callback routes', () => {
    expect(parseReturnTo('/signin', ORIGIN)).toBeNull()
    expect(parseReturnTo('/signin?error=x', ORIGIN)).toBeNull()
    expect(parseReturnTo('/callback', ORIGIN)).toBeNull()
    expect(parseReturnTo('/callback/x', ORIGIN)).toBeNull()
    expect(parseReturnTo('/signing-keys', ORIGIN)).toBe('/signing-keys')
  })
})

describe('parseReturnTo invitation fragment', () => {
  it('keeps the token fragment of the accept link through the redirect round trip', () => {
    const href = '/invitations/accept#token=a%2Bb'
    const signin = `/signin?redirect=${encodeURIComponent(href)}`
    const redirect = new URLSearchParams(signin.split('?')[1]).get('redirect')
    expect(parseReturnTo(redirect, ORIGIN)).toBe(href)
  })
})
