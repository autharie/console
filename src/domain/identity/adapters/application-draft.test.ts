import { describe, expect, it } from 'vitest'

import {
  buildUpdate,
  countChanges,
  draftErrors,
  draftFromDetail,
  hasErrors,
  listDelta,
  minutesToSeconds,
  secondsToMinutes,
  syncEntries,
  toggleEntry,
  updateOperation,
} from './application-draft'
import type { ApplicationDetail } from './iam-result'

const detail: ApplicationDetail = {
  id: 'a1',
  clientId: 'portal-1a2b3c',
  name: 'Portal',
  enabled: true,
  clientType: 'public',
  publicClient: true,
  serviceAccountEnabled: false,
  protocol: 'openid-connect',
  registrationSource: 'console',
  createdAt: '2026-12-08T10:00:00Z',
  directAccessGrantsEnabled: false,
  requirePkce: true,
  tokenExchangeEnabled: false,
  consentRequired: false,
  oauthDeviceCodeGrantEnabled: false,
  redirectUris: [
    { id: 'r1', value: 'https://a.example.com/cb', enabled: true },
    { id: 'r2', value: 'http://localhost:5173/cb', enabled: true },
  ],
  postLogoutRedirectUris: [{ id: 'p1', value: 'https://a.example.com/out', enabled: true }],
  webOrigins: [{ id: 'w1', value: 'https://a.example.com' }],
  accessTokenLifetime: 300,
  refreshTokenLifetime: 1800,
  idTokenLifetime: null,
  temporaryTokenLifetime: 90,
  backchannelLogoutUri: null,
  backchannelLogoutSessionRequired: false,
  updatedAt: null,
}

describe('minutes and seconds', () => {
  it('shows whole minutes and rounds the rest', () => {
    expect(secondsToMinutes(300)).toBe('5')
    expect(secondsToMinutes(90)).toBe('1.5')
    expect(secondsToMinutes(null)).toBe('')
  })

  it('stores seconds, and null for empty', () => {
    expect(minutesToSeconds('5')).toEqual({ seconds: 300 })
    expect(minutesToSeconds('1.5')).toEqual({ seconds: 90 })
    expect(minutesToSeconds('  ')).toEqual({ seconds: null })
  })

  it('refuses text, zero and more than 30 days', () => {
    expect(minutesToSeconds('abc')).toHaveProperty('error')
    expect(minutesToSeconds('-1')).toHaveProperty('error')
    expect(minutesToSeconds('0')).toHaveProperty('error')
    expect(minutesToSeconds('43201')).toHaveProperty('error')
    expect(minutesToSeconds('43200')).toEqual({ seconds: 2_592_000 })
  })

  it('round-trips the stored values', () => {
    for (const seconds of [1, 59, 61, 90, 100, 300, 2_592_000]) {
      expect(minutesToSeconds(secondsToMinutes(seconds))).toEqual({ seconds })
    }
  })
})

describe('draft against the loaded detail', () => {
  it('has no change when untouched', () => {
    const draft = draftFromDetail(detail)
    expect(buildUpdate(detail, draft)).toEqual({})
    expect(countChanges(detail, draft)).toBe(0)
  })

  it('sends only the changed fields', () => {
    const draft = { ...draftFromDetail(detail), name: ' Portal 2 ', consentRequired: true }
    expect(buildUpdate(detail, draft)).toEqual({ name: 'Portal 2', consentRequired: true })
    expect(countChanges(detail, draft)).toBe(2)
  })

  it('sends null to clear a lifetime and seconds to set one', () => {
    const draft = {
      ...draftFromDetail(detail),
      accessTokenMinutes: '',
      idTokenMinutes: '10',
    }
    expect(buildUpdate(detail, draft)).toEqual({ accessTokenLifetime: null, idTokenLifetime: 600 })
  })

  it('leaves an unchanged odd lifetime alone', () => {
    const draft = { ...draftFromDetail(detail), name: 'Other' }
    expect(buildUpdate(detail, draft)).not.toHaveProperty('temporaryTokenLifetime')
  })

  it('clears the back-channel URI with null and sets it trimmed', () => {
    const set = { ...draftFromDetail(detail), backchannelLogoutUri: ' https://a.example.com/bc ' }
    expect(buildUpdate(detail, set)).toEqual({ backchannelLogoutUri: 'https://a.example.com/bc' })
    const loaded = { ...detail, backchannelLogoutUri: 'https://a.example.com/bc' }
    const cleared = { ...draftFromDetail(loaded), backchannelLogoutUri: '' }
    expect(buildUpdate(loaded, cleared)).toEqual({ backchannelLogoutUri: null })
  })

  it('sends the whole list when an entry is toggled, added or removed', () => {
    const base = draftFromDetail(detail)
    const toggled = {
      ...base,
      redirectUris: [{ ...base.redirectUris[0], enabled: false }, base.redirectUris[1]],
    }
    expect(buildUpdate(detail, toggled)).toEqual({ redirectUris: toggled.redirectUris })
    expect(countChanges(detail, toggled)).toBe(1)

    const grown = {
      ...base,
      postLogoutRedirectUris: [
        ...base.postLogoutRedirectUris,
        { value: 'https://a.example.com/bye', enabled: true },
      ],
      webOrigins: [],
    }
    const update = buildUpdate(detail, grown)
    expect(update.postLogoutRedirectUris).toHaveLength(2)
    expect(update.webOrigins).toEqual([])
    expect(update).not.toHaveProperty('redirectUris')
    expect(countChanges(detail, grown)).toBe(2)
  })

  it('does not see a reorder as a change', () => {
    const base = draftFromDetail(detail)
    const draft = { ...base, redirectUris: [...base.redirectUris].reverse() }
    expect(buildUpdate(detail, draft)).toEqual({})
  })

  it('counts list entries one by one', () => {
    expect(
      listDelta(
        [
          { value: 'a', enabled: true },
          { value: 'b', enabled: true },
        ],
        [
          { value: 'b', enabled: false },
          { value: 'c', enabled: true },
        ]
      )
    ).toEqual({ added: 1, removed: 1, toggled: 1 })
  })
})

describe('list entries', () => {
  const current = [
    { value: 'a', enabled: false },
    { value: 'b', enabled: true },
  ]

  it('keeps the state of kept entries and enables new ones', () => {
    expect(syncEntries(current, ['a', 'c'])).toEqual([
      { value: 'a', enabled: false },
      { value: 'c', enabled: true },
    ])
  })

  it('toggles one entry only', () => {
    expect(toggleEntry(current, 'a', true)).toEqual([
      { value: 'a', enabled: true },
      { value: 'b', enabled: true },
    ])
    expect(current[0].enabled).toBe(false)
  })
})

describe('draft errors', () => {
  it('accepts the loaded detail', () => {
    expect(hasErrors(draftErrors(draftFromDetail(detail)))).toBe(false)
  })

  it('flags a blank name, a bad lifetime and a bad back-channel URI', () => {
    const errors = draftErrors({
      ...draftFromDetail(detail),
      name: ' ',
      idTokenMinutes: '0',
      backchannelLogoutUri: 'ftp://x',
    })
    expect(errors.name).toBeTruthy()
    expect(errors.idTokenMinutes).toBeTruthy()
    expect(errors.backchannelLogoutUri).toBeTruthy()
    expect(errors.accessTokenMinutes).toBeUndefined()
  })

  it('accepts https and loopback http for the back-channel URI', () => {
    const draft = draftFromDetail(detail)
    expect(draftErrors({ ...draft, backchannelLogoutUri: 'https://a.example.com/bc' })).toEqual({})
    expect(draftErrors({ ...draft, backchannelLogoutUri: 'http://localhost:8080/bc' })).toEqual({})
    expect(
      draftErrors({ ...draft, backchannelLogoutUri: 'http://a.example.com/bc' })
    ).toHaveProperty('backchannelLogoutUri')
  })
})

describe('update operation', () => {
  it('maps to the wire names and keeps absent fields absent', () => {
    expect(
      updateOperation('a1', {
        requirePkce: false,
        accessTokenLifetime: null,
        redirectUris: [{ value: 'https://a.example.com/cb', enabled: false }],
        webOrigins: ['https://a.example.com'],
      })
    ).toEqual({
      type: 'applications.update',
      id: 'a1',
      require_pkce: false,
      access_token_lifetime: null,
      redirect_uris: [{ value: 'https://a.example.com/cb', enabled: false }],
      web_origins: ['https://a.example.com'],
    })
  })
})

describe('type-aware drafts', () => {
  const machine: ApplicationDetail = {
    ...detail,
    clientType: 'confidential',
    publicClient: false,
    serviceAccountEnabled: true,
    redirectUris: [],
    postLogoutRedirectUris: [],
    webOrigins: [],
  }

  it('never sends code-flow fields for a machine client', () => {
    const draft = {
      ...draftFromDetail(machine),
      requirePkce: false,
      consentRequired: true,
      backchannelLogoutUri: 'https://x.test/out',
      backchannelLogoutSessionRequired: true,
      redirectUris: [{ value: 'https://x.test/cb', enabled: true }],
      postLogoutRedirectUris: [{ value: 'https://x.test/o', enabled: true }],
      webOrigins: ['https://x.test'],
      accessTokenMinutes: '10',
    }
    expect(buildUpdate(machine, draft)).toEqual({ accessTokenLifetime: 600 })
    expect(countChanges(machine, draft)).toBe(1)
  })

  it('ignores code-flow fields for a device client', () => {
    const device: ApplicationDetail = {
      ...machine,
      serviceAccountEnabled: false,
      clientType: 'public',
      oauthDeviceCodeGrantEnabled: true,
    }
    const draft = { ...draftFromDetail(device), consentRequired: true, enabled: false }
    expect(buildUpdate(device, draft)).toEqual({ enabled: false })
    expect(countChanges(device, draft)).toBe(1)
  })

  it('still sends code-flow fields for a code client', () => {
    const draft = { ...draftFromDetail(detail), consentRequired: true }
    expect(buildUpdate(detail, draft)).toEqual({ consentRequired: true })
  })

  it('skips the logout validation for types without it', () => {
    const draft = { ...draftFromDetail(machine), backchannelLogoutUri: 'nope' }
    expect(draftErrors(draft, 'm2m')).toEqual({})
    expect(draftErrors(draft, 'web').backchannelLogoutUri).toBeDefined()
  })
})
