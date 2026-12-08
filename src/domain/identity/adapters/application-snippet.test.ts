import { describe, expect, it } from 'vitest'

import { applicationSnippet, discoveryUrl } from './application-snippet'

const base = { issuer: 'https://id.example.com/realms/acme', clientId: 'cid-123' }

describe('discoveryUrl', () => {
  it('appends the well-known path', () => {
    expect(discoveryUrl('https://id.example.com/realms/acme/')).toBe(
      'https://id.example.com/realms/acme/.well-known/openid-configuration'
    )
  })
})

describe('applicationSnippet', () => {
  it('builds the spa snippet', () => {
    const out = applicationSnippet({ ...base, kind: 'spa', redirectUri: 'https://app.test/cb' })
    expect(out.caption).toBe('TypeScript · oidc-client-ts')
    expect(out.code).toContain("import { UserManager } from 'oidc-client-ts'")
    expect(out.code).toContain("authority: 'https://id.example.com/realms/acme'")
    expect(out.code).toContain("client_id: 'cid-123'")
    expect(out.code).toContain("redirect_uri: 'https://app.test/cb'")
    expect(out.code).toContain("response_type: 'code'")
    expect(out.code).toContain("scope: 'openid profile email'")
  })

  it('uses a placeholder redirect for spa', () => {
    const out = applicationSnippet({ ...base, kind: 'spa' })
    expect(out.code).toContain("redirect_uri: 'https://your-app.example.com/callback'")
  })

  it('builds the web env block without a real secret', () => {
    const out = applicationSnippet({ ...base, kind: 'web', redirectUri: 'https://w.test/cb' })
    expect(out.caption).toBe('.env')
    expect(out.code).toBe(
      [
        'OIDC_ISSUER=https://id.example.com/realms/acme',
        'OIDC_CLIENT_ID=cid-123',
        'OIDC_CLIENT_SECRET=<paste the secret>',
        'OIDC_REDIRECT_URI=https://w.test/cb',
      ].join('\n')
    )
  })

  it('uses a placeholder redirect for web', () => {
    expect(applicationSnippet({ ...base, kind: 'web' }).code).toContain(
      'OIDC_REDIRECT_URI=https://your-app.example.com/callback'
    )
  })

  it('builds the native json config', () => {
    const out = applicationSnippet({ ...base, kind: 'native' })
    expect(out.caption).toBe('JSON config')
    expect(JSON.parse(out.code)).toEqual({
      issuer: base.issuer,
      clientId: 'cid-123',
      redirectUri: 'com.example.app://oauth',
      scopes: ['openid', 'profile', 'email'],
    })
  })

  it('uses the given native redirect', () => {
    const out = applicationSnippet({ ...base, kind: 'native', redirectUri: 'my.app://cb' })
    expect(JSON.parse(out.code).redirectUri).toBe('my.app://cb')
  })

  it('builds the m2m curl', () => {
    const out = applicationSnippet({ ...base, kind: 'm2m', redirectUri: 'ignored' })
    expect(out.caption).toBe('curl')
    expect(out.code).toContain(
      'curl -X POST https://id.example.com/realms/acme/protocol/openid-connect/token'
    )
    expect(out.code).toContain('grant_type=client_credentials')
    expect(out.code).toContain('client_id=cid-123')
    expect(out.code).toContain('client_secret=<paste the secret>')
    expect(out.code).not.toContain('ignored')
  })

  it('builds the device flow curls', () => {
    const out = applicationSnippet({ ...base, kind: 'device', redirectUri: 'ignored' })
    expect(out.caption).toBe('curl')
    expect(out.code).toContain(
      'curl -X POST https://id.example.com/realms/acme/protocol/openid-connect/auth/device'
    )
    expect(out.code).toContain('client_id=cid-123')
    expect(out.code).toContain('scope=openid profile')
    expect(out.code).toContain(
      'curl -X POST https://id.example.com/realms/acme/protocol/openid-connect/token'
    )
    expect(out.code).toContain('grant_type=urn:ietf:params:oauth:grant-type:device_code')
    expect(out.code).not.toContain('ignored')
    expect(out.code).not.toContain('client_secret')
  })
})
