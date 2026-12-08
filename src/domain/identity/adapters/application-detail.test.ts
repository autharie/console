import { describe, expect, it } from 'vitest'

import { clientTypeLabel, formatDay, protocolLabel } from './application'
import { parseApplicationDetail, parseRevealedSecret } from './iam-result'

const base = {
  id: '0b9ad3c4-4a5f-4c3b-8d57-0b2d6d9e1a22',
  client_id: 'portal-1a2b3c',
  name: 'Portal',
  enabled: true,
  client_type: 'public',
  public_client: true,
  service_account_enabled: false,
  protocol: 'openid-connect',
  registration_source: 'console',
  created_at: '2026-12-08T10:00:00Z',
  direct_access_grants_enabled: false,
  require_pkce: true,
  token_exchange_enabled: false,
  consent_required: false,
  oauth_device_code_grant_enabled: true,
  backchannel_logout_session_required: true,
  redirect_uris: [{ id: 'r1', value: 'https://app.example.com/cb', enabled: false }],
  post_logout_redirect_uris: [{ id: 'p1', value: 'https://app.example.com/out', enabled: true }],
  web_origins: [{ id: 'w1', value: 'https://app.example.com' }],
}

describe('application detail', () => {
  it('parses the full shape', () => {
    const detail = parseApplicationDetail({
      ...base,
      access_token_lifetime: 300,
      temporary_token_lifetime: 120,
      backchannel_logout_uri: 'https://app.example.com/logout',
      updated_at: '2026-12-09T10:00:00Z',
    })
    expect(detail.redirectUris).toEqual([
      { id: 'r1', value: 'https://app.example.com/cb', enabled: false },
    ])
    expect(detail.postLogoutRedirectUris[0]).toEqual({
      id: 'p1',
      value: 'https://app.example.com/out',
      enabled: true,
    })
    expect(detail.webOrigins).toEqual([{ id: 'w1', value: 'https://app.example.com' }])
    expect(detail.oauthDeviceCodeGrantEnabled).toBe(true)
    expect(detail.backchannelLogoutSessionRequired).toBe(true)
    expect(detail.temporaryTokenLifetime).toBe(120)
    expect(detail.backchannelLogoutUri).toBe('https://app.example.com/logout')
  })

  it('reads omitted optional fields as null', () => {
    const detail = parseApplicationDetail(base)
    expect(detail.accessTokenLifetime).toBeNull()
    expect(detail.refreshTokenLifetime).toBeNull()
    expect(detail.idTokenLifetime).toBeNull()
    expect(detail.temporaryTokenLifetime).toBeNull()
    expect(detail.backchannelLogoutUri).toBeNull()
    expect(detail.updatedAt).toBeNull()
  })

  it('refuses bad entries', () => {
    expect(() => parseApplicationDetail({ ...base, redirect_uris: ['https://a.com'] })).toThrow()
    expect(() =>
      parseApplicationDetail({ ...base, redirect_uris: [{ id: 'r', value: 'https://a.com' }] })
    ).toThrow()
    expect(() =>
      parseApplicationDetail({
        ...base,
        post_logout_redirect_uris: [{ value: 'x', enabled: true }],
      })
    ).toThrow()
    expect(() =>
      parseApplicationDetail({ ...base, web_origins: [{ id: 'w', value: 4 }] })
    ).toThrow()
    expect(() => parseApplicationDetail({ ...base, web_origins: 'x' })).toThrow()
  })

  it('refuses a detail without the new flags', () => {
    const { oauth_device_code_grant_enabled: _, ...rest } = base
    expect(() => parseApplicationDetail(rest)).toThrow()
  })
})

describe('revealed secret', () => {
  it('reads the client secret', () => {
    expect(parseRevealedSecret({ client_secret: 's3cret' })).toBe('s3cret')
  })

  it('refuses an answer without it', () => {
    expect(() => parseRevealedSecret({})).toThrow()
    expect(() => parseRevealedSecret({ client_secret: 1 })).toThrow()
  })
})

describe('summary labels', () => {
  it('formats a day in UTC and falls back to a dash', () => {
    expect(formatDay('2026-12-08T23:30:00Z')).toBe('Dec 8, 2026')
    expect(formatDay(null)).toBe('—')
    expect(formatDay('nope')).toBe('—')
  })

  it('names the protocol and the client type', () => {
    expect(protocolLabel('openid-connect')).toBe('OpenID Connect')
    expect(protocolLabel('saml')).toBe('saml')
    expect(clientTypeLabel('confidential')).toBe('Confidential')
    expect(clientTypeLabel('')).toBe('—')
  })
})
