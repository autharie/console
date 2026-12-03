import { describe, expect, it } from 'vitest'

import { isUnsubstituted, resolveApiUrl, resolveConfig } from './config'

const prodFile = {
  api_url: 'https://app.example.com/api',
  oidc_issuer_url: 'https://iam.example.com/realms/autharie',
  oidc_client_id: 'console',
}

describe('resolveApiUrl', () => {
  it('defaults to localhost in dev', () => {
    expect(resolveApiUrl(undefined, false)).toBe('http://localhost:7777')
    expect(resolveApiUrl('http://x.test', false)).toBe('http://x.test')
  })

  it('fails fast in production without a URL', () => {
    expect(() => resolveApiUrl(undefined, true)).toThrow(/required/)
  })

  it('requires https in production', () => {
    expect(() => resolveApiUrl('http://api.example.com', true)).toThrow(/https/)
    expect(resolveApiUrl('https://api.example.com', true)).toBe('https://api.example.com')
  })
})

describe('resolveConfig', () => {
  it('reads the values the container wrote into config.json', () => {
    expect(resolveConfig(prodFile, { PROD: true })).toEqual({
      apiUrl: 'https://app.example.com/api',
      oidcIssuerUrl: 'https://iam.example.com/realms/autharie',
      oidcClientId: 'console',
    })
  })

  it('prefers config.json over the build environment', () => {
    const config = resolveConfig(prodFile, {
      PROD: true,
      VITE_API_URL: 'https://baked.example.com',
      VITE_OIDC_CLIENT_ID: 'baked',
    })
    expect(config.apiUrl).toBe('https://app.example.com/api')
    expect(config.oidcClientId).toBe('console')
  })

  it('ignores the placeholders the dev server serves untouched', () => {
    const template = {
      api_url: '${API_URL}',
      oidc_issuer_url: '${OIDC_ISSUER_URL}',
      oidc_client_id: '${OIDC_CLIENT_ID}',
    }
    expect(
      resolveConfig(template, {
        PROD: false,
        VITE_OIDC_ISSUER_URL: 'http://localhost:3334/realms/autharie',
        VITE_OIDC_CLIENT_ID: 'console',
      })
    ).toEqual({
      apiUrl: 'http://localhost:7777',
      oidcIssuerUrl: 'http://localhost:3334/realms/autharie',
      oidcClientId: 'console',
    })
  })

  it('refuses a production build that nobody can sign into', () => {
    expect(() => resolveConfig({ api_url: 'https://app.example.com/api' }, { PROD: true })).toThrow(
      /OIDC_ISSUER_URL and OIDC_CLIENT_ID/
    )
  })

  it('recognises a placeholder and nothing else', () => {
    expect(isUnsubstituted('${API_URL}')).toBe(true)
    expect(isUnsubstituted('https://x.test/${API_URL}')).toBe(false)
  })
})
