import { describe, expect, it } from 'vitest'

import { invitationLink } from './invitation-link'

describe('invitationLink', () => {
  it('puts the token in the fragment', () => {
    expect(invitationLink('https://console.example.com', 'abc')).toBe(
      'https://console.example.com/invitations/accept#token=abc'
    )
  })

  it('encodes the token', () => {
    expect(invitationLink('https://c.io', 'a+b/c&d=e f')).toBe(
      'https://c.io/invitations/accept#token=a%2Bb%2Fc%26d%3De%20f'
    )
  })
})
