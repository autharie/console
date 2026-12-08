import { describe, expect, it } from 'vitest'

import {
  EXPIRY_CHOICES,
  expiryDays,
  expiryLabel,
  lastUsedLabel,
  parseApiToken,
  parseApiTokens,
  parseCreatedApiToken,
  toTokenRow,
} from './api-token'

const wire = {
  id: 't1',
  name: 'ci',
  role_id: 'r1',
  role_name: 'Developer',
  created_by: { id: 'u1', name: 'Ada' },
  created_at: '2026-12-01T10:00:00Z',
  expires_at: '2027-03-01T10:00:00Z',
  last_used_at: null,
}

describe('api token parsers', () => {
  it('parses a token into camelCase', () => {
    expect(parseApiToken(wire)).toEqual({
      id: 't1',
      name: 'ci',
      roleId: 'r1',
      roleName: 'Developer',
      createdBy: { id: 'u1', name: 'Ada' },
      createdAt: '2026-12-01T10:00:00Z',
      expiresAt: '2027-03-01T10:00:00Z',
      lastUsedAt: null,
    })
  })

  it('accepts null expiry and a last use date', () => {
    const token = parseApiToken({ ...wire, expires_at: null, last_used_at: '2026-12-02T10:00:00Z' })
    expect(token.expiresAt).toBeNull()
    expect(token.lastUsedAt).toBe('2026-12-02T10:00:00Z')
  })

  it('rejects malformed tokens', () => {
    expect(() => parseApiToken(null)).toThrow()
    expect(() => parseApiToken('x')).toThrow()
    expect(() => parseApiToken({ ...wire, id: 3 })).toThrow()
    expect(() => parseApiToken({ ...wire, role_name: undefined })).toThrow()
    expect(() => parseApiToken({ ...wire, created_by: null })).toThrow()
    expect(() => parseApiToken({ ...wire, created_by: { id: 'u' } })).toThrow()
    expect(() => parseApiToken({ ...wire, expires_at: 5 })).toThrow()
    expect(() => parseApiToken({ ...wire, last_used_at: undefined })).toThrow()
  })

  it('parses a list and rejects a malformed one', () => {
    expect(parseApiTokens({ data: [wire] })).toHaveLength(1)
    expect(parseApiTokens({ data: [] })).toEqual([])
    expect(() => parseApiTokens({})).toThrow()
    expect(() => parseApiTokens({ data: 'x' })).toThrow()
    expect(() => parseApiTokens({ data: [wire, {}] })).toThrow()
  })

  it('never exposes a secret in the list', () => {
    const [token] = parseApiTokens({ data: [{ ...wire, secret: 'aut_leak' }] })
    expect('secret' in token).toBe(false)
    expect(JSON.stringify(token)).not.toContain('aut_leak')
  })

  it('reads the secret of a created token', () => {
    const created = parseCreatedApiToken({ data: { ...wire, secret: 'aut_abc' } })
    expect(created.secret).toBe('aut_abc')
    expect(created.name).toBe('ci')
  })

  it('rejects a created token without a secret', () => {
    expect(() => parseCreatedApiToken({ data: wire })).toThrow()
    expect(() => parseCreatedApiToken({ data: { ...wire, secret: '' } })).toThrow()
    expect(() => parseCreatedApiToken({ data: { ...wire, secret: 4 } })).toThrow()
    expect(() => parseCreatedApiToken({})).toThrow()
  })
})

describe('api token labels', () => {
  const now = Date.parse('2026-12-02T10:00:00Z')

  it('maps expiry choices to days', () => {
    expect(EXPIRY_CHOICES.map((c) => c.value)).toEqual(['30', '90', '365', 'never'])
    expect(expiryDays('30')).toBe(30)
    expect(expiryDays('365')).toBe(365)
    expect(expiryDays('never')).toBeNull()
  })

  it('labels last use', () => {
    expect(lastUsedLabel(null, now)).toBe('Never')
    expect(lastUsedLabel('2026-12-02T09:55:00Z', now)).toBe('5 min ago')
  })

  it('labels expiry', () => {
    expect(expiryLabel(null)).toBe('Never')
    expect(expiryLabel('2027-03-01T10:00:00Z')).toBe('Mar 1, 2027')
  })

  it('builds a table row', () => {
    expect(toTokenRow(parseApiToken(wire), now)).toEqual({
      id: 't1',
      name: 'ci',
      role: 'Developer',
      createdBy: 'Ada',
      lastUsed: 'Never',
      expires: 'Mar 1, 2027',
    })
  })
})
