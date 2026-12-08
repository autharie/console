import { describe, expect, it } from 'vitest'

import {
  applicationChanges,
  editKind,
  hasChanges,
  isRedirectUri,
  isWebOrigin,
  splitLines,
  validateEditApplication,
  validateNewApplication,
} from './application-form'
import { parseApplicationCreated, parseApplicationRef } from './iam-result'

describe('application answers', () => {
  it('parses a created application without a secret', () => {
    expect(parseApplicationCreated({ id: 'a1', client_id: 'portal-1a2b3c' })).toEqual({
      id: 'a1',
      clientId: 'portal-1a2b3c',
      clientSecret: null,
    })
  })

  it('keeps the secret of a confidential application', () => {
    expect(
      parseApplicationCreated({ id: 'a1', client_id: 'svc', client_secret: 's3cret' }).clientSecret
    ).toBe('s3cret')
  })

  it('refuses a created application without id or client id', () => {
    expect(() => parseApplicationCreated({ client_id: 'x' })).toThrow()
    expect(() => parseApplicationCreated({ id: 'a1' })).toThrow()
    expect(() => parseApplicationCreated('nope')).toThrow()
  })

  it('parses the reference answered by update and delete', () => {
    expect(parseApplicationRef({ id: 'a1' })).toEqual({ id: 'a1' })
    expect(() => parseApplicationRef({})).toThrow()
  })
})

describe('redirect URIs', () => {
  it('accepts https and local http', () => {
    expect(isRedirectUri('https://app.example.com/cb', 'spa')).toBe(true)
    expect(isRedirectUri('http://localhost:3000/cb', 'web')).toBe(true)
    expect(isRedirectUri('http://127.0.0.1:8080/cb', 'spa')).toBe(true)
    expect(isRedirectUri('http://[::1]:8080/cb', 'spa')).toBe(true)
  })

  it('refuses remote http, fragments, spaces and relative values', () => {
    expect(isRedirectUri('http://app.example.com/cb', 'spa')).toBe(false)
    expect(isRedirectUri('https://app.example.com/cb#x', 'spa')).toBe(false)
    expect(isRedirectUri('https://app.example.com/a b', 'spa')).toBe(false)
    expect(isRedirectUri('/callback', 'spa')).toBe(false)
    expect(isRedirectUri('https://', 'spa')).toBe(false)
    expect(isRedirectUri(`https://a.com/${'x'.repeat(2048)}`, 'spa')).toBe(false)
  })

  it('allows a custom scheme only for native', () => {
    expect(isRedirectUri('fr.acme.app://oauth', 'native')).toBe(true)
    expect(isRedirectUri('fr.acme.app://oauth', 'spa')).toBe(false)
    expect(isRedirectUri('fr.acme.app://oauth', 'web')).toBe(false)
  })
})

describe('web origins', () => {
  it('accepts scheme://host[:port] only', () => {
    expect(isWebOrigin('https://app.example.com')).toBe(true)
    expect(isWebOrigin('https://app.example.com:8443')).toBe(true)
    expect(isWebOrigin('http://localhost:5173')).toBe(true)
    expect(isWebOrigin('https://app.example.com/')).toBe(false)
    expect(isWebOrigin('https://app.example.com/path')).toBe(false)
    expect(isWebOrigin('http://app.example.com')).toBe(false)
    expect(isWebOrigin('app.example.com')).toBe(false)
  })
})

describe('lines', () => {
  it('trims, drops blanks and duplicates', () => {
    expect(splitLines(' a \r\n\nb\na\n')).toEqual(['a', 'b'])
  })
})

describe('new application validation', () => {
  const base = {
    name: 'Portal',
    kind: 'spa' as const,
    redirects: 'https://app.example.com/cb',
    origins: '',
  }

  it('accepts a valid single-page app', () => {
    expect(validateNewApplication(base)).toEqual({})
  })

  it('requires a name of at most 100 characters', () => {
    expect(validateNewApplication({ ...base, name: '  ' }).name).toBeTruthy()
    expect(validateNewApplication({ ...base, name: 'x'.repeat(101) }).name).toBeTruthy()
    expect(validateNewApplication({ ...base, name: 'x'.repeat(100) }).name).toBeUndefined()
  })

  it('accepts an application without redirect URIs', () => {
    expect(validateNewApplication({ ...base, redirects: '' })).toEqual({})
    expect(validateNewApplication({ ...base, kind: 'web', redirects: '', origins: '' })).toEqual({})
    expect(validateNewApplication({ ...base, kind: 'm2m', redirects: '' })).toEqual({})
  })

  it('ignores redirects and origins of machine to machine', () => {
    expect(
      validateNewApplication({ ...base, kind: 'm2m', redirects: 'nope', origins: 'nope' })
    ).toEqual({})
  })

  it('refuses more than ten entries and bad entries', () => {
    const many = Array.from({ length: 11 }, (_, i) => `https://a.com/${i}`).join('\n')
    expect(validateNewApplication({ ...base, redirects: many }).redirects).toBeTruthy()
    expect(validateNewApplication({ ...base, redirects: 'http://a.com' }).redirects).toBeTruthy()
    const origins = Array.from({ length: 11 }, (_, i) => `https://a${i}.com`).join('\n')
    expect(validateNewApplication({ ...base, origins }).origins).toBeTruthy()
    expect(validateNewApplication({ ...base, origins: 'https://a.com/x' }).origins).toBeTruthy()
  })
})

describe('edit validation', () => {
  it('checks the name and the redirects of the kind', () => {
    expect(
      validateEditApplication({ name: '', kind: 'web', redirects: 'https://a.com' }).name
    ).toBeTruthy()
    expect(validateEditApplication({ name: 'x', kind: 'web', redirects: '' })).toEqual({})
    expect(
      validateEditApplication({ name: 'x', kind: 'web', redirects: 'http://a.com' }).redirects
    ).toBeTruthy()
    expect(validateEditApplication({ name: 'x', kind: 'm2m', redirects: '' })).toEqual({})
  })
})

describe('changes', () => {
  const original = {
    name: 'Portal',
    enabled: true,
    redirectUris: ['https://a.com', 'https://b.com'],
  }

  it('reports nothing when nothing changed', () => {
    expect(
      hasChanges(
        applicationChanges(original, {
          name: ' Portal ',
          enabled: true,
          redirectUris: ['https://b.com', 'https://a.com'],
        })
      )
    ).toBe(false)
  })

  it('reports only the changed fields', () => {
    expect(applicationChanges(original, { ...original, name: 'Admin' })).toEqual({ name: 'Admin' })
    expect(applicationChanges(original, { ...original, enabled: false })).toEqual({
      enabled: false,
    })
    expect(applicationChanges(original, { ...original, redirectUris: ['https://a.com'] })).toEqual({
      redirectUris: ['https://a.com'],
    })
    expect(applicationChanges(original, { ...original, redirectUris: [] })).toEqual({
      redirectUris: [],
    })
  })
})

describe('edit kind', () => {
  it('derives the kind from the type and the redirects', () => {
    expect(editKind('Machine to machine', [])).toBe('m2m')
    expect(editKind('Web server', ['https://a.com'])).toBe('web')
    expect(editKind('Single-page app', ['https://a.com'])).toBe('spa')
    expect(editKind('Single-page app', ['https://a.com', 'app://cb'])).toBe('native')
  })
})
