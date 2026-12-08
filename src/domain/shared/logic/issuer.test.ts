import { describe, expect, it } from 'vitest'

import { realmIssuer } from './issuer'

describe('realmIssuer', () => {
  it('joins the hostname and the realm', () => {
    expect(realmIssuer('auth.acme.test', 'customers')).toBe(
      'https://auth.acme.test/realms/customers'
    )
  })

  it('falls back to the host alone when the realm is unknown', () => {
    expect(realmIssuer('auth.acme.test', undefined)).toBe('https://auth.acme.test')
  })

  it('is empty while the deployment has no hostname', () => {
    expect(realmIssuer(undefined, 'customers')).toBe('')
  })
})
