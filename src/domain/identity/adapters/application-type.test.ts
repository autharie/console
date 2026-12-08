import { describe, expect, it } from 'vitest'

import {
  APPLICATION_TYPE_META,
  availableTabs,
  inferApplicationType,
  kindOf,
  resolveTab,
  settingsVisibility,
  type ApplicationShape,
  type ApplicationType,
} from './application-type'

const base: ApplicationShape = {
  serviceAccountEnabled: false,
  oauthDeviceCodeGrantEnabled: false,
  clientType: 'confidential',
  publicClient: false,
  redirectUris: ['https://a.test/cb'],
}

describe('inferApplicationType', () => {
  it('prefers machine to machine', () => {
    expect(
      inferApplicationType({
        ...base,
        serviceAccountEnabled: true,
        oauthDeviceCodeGrantEnabled: true,
      })
    ).toBe('m2m')
  })

  it('detects a device client only without redirect URIs', () => {
    expect(
      inferApplicationType({ ...base, oauthDeviceCodeGrantEnabled: true, redirectUris: [] })
    ).toBe('device')
    expect(inferApplicationType({ ...base, oauthDeviceCodeGrantEnabled: true })).toBe('web')
  })

  it('splits public clients into spa and native', () => {
    expect(inferApplicationType({ ...base, clientType: 'public', publicClient: true })).toBe('spa')
    expect(inferApplicationType({ ...base, clientType: 'public' })).toBe('native')
  })

  it('falls back to web', () => {
    expect(inferApplicationType(base)).toBe('web')
    expect(inferApplicationType({ ...base, publicClient: true })).toBe('web')
  })
})

describe('type metadata', () => {
  it('carries the labels, flows and capabilities', () => {
    expect(APPLICATION_TYPE_META.native).toMatchObject({
      label: 'Mobile or desktop',
      flow: 'Authorization Code + PKCE',
      usesAuthorizationCode: true,
      holdsSecret: true,
    })
    expect(APPLICATION_TYPE_META.spa).toMatchObject({
      label: 'Single-page app',
      usesAuthorizationCode: true,
      holdsSecret: false,
    })
    expect(APPLICATION_TYPE_META.web).toMatchObject({
      label: 'Server-rendered web app',
      flow: 'Authorization Code',
      holdsSecret: true,
    })
    expect(APPLICATION_TYPE_META.m2m).toMatchObject({
      label: 'Machine to machine',
      flow: 'Client Credentials',
      usesAuthorizationCode: false,
      holdsSecret: true,
    })
    expect(APPLICATION_TYPE_META.device).toMatchObject({
      label: 'Device or CLI',
      flow: 'Device Authorization Grant (RFC 8628)',
      usesAuthorizationCode: false,
      holdsSecret: false,
    })
  })
})

describe('tabs by type', () => {
  const expected: Record<ApplicationType, string[]> = {
    native: ['overview', 'access', 'settings', 'secret'],
    spa: ['overview', 'access', 'settings'],
    web: ['overview', 'access', 'settings', 'secret'],
    m2m: ['overview', 'settings', 'secret'],
    device: ['overview', 'settings'],
  }
  it.each(Object.entries(expected))('lists the tabs of %s', (type, tabs) => {
    expect(availableTabs(type as ApplicationType)).toEqual(tabs)
  })

  it('falls back to overview for a tab the type lacks', () => {
    expect(resolveTab('m2m', 'access')).toBe('overview')
    expect(resolveTab('spa', 'secret')).toBe('overview')
    expect(resolveTab('device', 'secret')).toBe('overview')
    expect(resolveTab('web', 'access')).toBe('access')
    expect(resolveTab('web', undefined)).toBe('overview')
  })
})

describe('settings by type', () => {
  it('shows the code-flow options only for authorization-code types', () => {
    for (const type of ['native', 'spa', 'web'] as const) {
      expect(settingsVisibility(type)).toMatchObject({
        requirePkce: true,
        consent: true,
        backchannel: true,
        redirectCount: true,
      })
    }
    for (const type of ['m2m', 'device'] as const) {
      expect(settingsVisibility(type)).toMatchObject({
        requirePkce: false,
        consent: false,
        backchannel: false,
        redirectCount: false,
      })
    }
  })

  it('keeps grants and lifetimes for every type', () => {
    for (const type of ['native', 'spa', 'web', 'm2m', 'device'] as const) {
      expect(settingsVisibility(type)).toMatchObject({
        password: true,
        deviceGrant: true,
        lifetimes: true,
      })
    }
  })
})

describe('kindOf', () => {
  it('maps to the creation kind, none for device', () => {
    expect(kindOf('spa')).toBe('spa')
    expect(kindOf('m2m')).toBe('m2m')
    expect(kindOf('device')).toBeNull()
  })
})
