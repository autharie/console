import { describe, expect, it } from 'vitest'

import { safeExternalUrl } from './safe-url'

describe('safeExternalUrl', () => {
  it('accepts a plain https url', () => {
    expect(safeExternalUrl('https://pay.example.com/s/1?x=2')).toBe(
      'https://pay.example.com/s/1?x=2'
    )
  })

  it('rejects other schemes, credentials, garbage and empty values', () => {
    expect(safeExternalUrl('http://pay.example.com')).toBeNull()
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull()
    expect(safeExternalUrl('data:text/html,x')).toBeNull()
    expect(safeExternalUrl('https://user:pw@pay.example.com')).toBeNull()
    expect(safeExternalUrl('https://user@pay.example.com')).toBeNull()
    expect(safeExternalUrl('//pay.example.com')).toBeNull()
    expect(safeExternalUrl('not a url')).toBeNull()
    expect(safeExternalUrl('')).toBeNull()
    expect(safeExternalUrl(null)).toBeNull()
    expect(safeExternalUrl(undefined)).toBeNull()
  })

  it('applies a host allow-list to the host and its subdomains only', () => {
    const hosts = ['stripe.com']
    expect(safeExternalUrl('https://stripe.com/x', hosts)).toBe('https://stripe.com/x')
    expect(safeExternalUrl('https://invoice.stripe.com/x', hosts)).toBe(
      'https://invoice.stripe.com/x'
    )
    expect(safeExternalUrl('https://evilstripe.com/x', hosts)).toBeNull()
    expect(safeExternalUrl('https://stripe.com.evil.io/x', hosts)).toBeNull()
  })
})
