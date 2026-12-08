import { describe, expect, it } from 'vitest'

import {
  checkDomainName,
  checkedLabel,
  parseCustomDomain,
  parseCustomDomains,
  statusLabel,
  verifyFailureMessage,
} from './custom-domain'

const raw = {
  id: 'd1',
  name: 'login.acme.fr',
  status: 'pending',
  records: [
    { type: 'CNAME', name: 'login.acme.fr', value: 'x.autharie.cloud' },
    { type: 'TXT', name: '_autharie-challenge.login.acme.fr', value: 'autharie-verify=ab' },
  ],
  last_checked_at: '2026-12-08T10:00:00Z',
  last_error: 'the TXT record was not found',
  verified_at: null,
  created_at: '2026-12-08T09:00:00Z',
}

describe('parseCustomDomain', () => {
  it('maps a body to camelCase', () => {
    expect(parseCustomDomain({ data: raw })).toEqual({
      id: 'd1',
      name: 'login.acme.fr',
      status: 'pending',
      records: [
        { type: 'CNAME', name: 'login.acme.fr', value: 'x.autharie.cloud' },
        { type: 'TXT', name: '_autharie-challenge.login.acme.fr', value: 'autharie-verify=ab' },
      ],
      lastCheckedAt: '2026-12-08T10:00:00Z',
      lastError: 'the TXT record was not found',
      verifiedAt: null,
      createdAt: '2026-12-08T09:00:00Z',
    })
  })

  it('accepts null timestamps and error', () => {
    const parsed = parseCustomDomain({
      data: { ...raw, last_checked_at: null, last_error: null, status: 'verified' },
    })
    expect(parsed.lastCheckedAt).toBeNull()
    expect(parsed.lastError).toBeNull()
    expect(parsed.status).toBe('verified')
  })

  it.each([
    ['no body', undefined],
    ['no data', {}],
    ['data is a list', { data: [] }],
    ['no id', { data: { ...raw, id: undefined } }],
    ['unknown status', { data: { ...raw, status: 'active' } }],
    ['records not a list', { data: { ...raw, records: 'x' } }],
    [
      'record with unknown type',
      { data: { ...raw, records: [{ type: 'A', name: 'a', value: 'b' }] } },
    ],
    ['record without value', { data: { ...raw, records: [{ type: 'TXT', name: 'a' }] } }],
    ['timestamp is a number', { data: { ...raw, last_checked_at: 3 } }],
    ['last_error is a number', { data: { ...raw, last_error: 3 } }],
    ['no created_at', { data: { ...raw, created_at: undefined } }],
  ])('rejects %s', (_label, body) => {
    expect(() => parseCustomDomain(body)).toThrow('Malformed custom domain response')
  })
})

describe('parseCustomDomains', () => {
  it('maps a list', () => {
    expect(parseCustomDomains({ data: [raw, { ...raw, id: 'd2' }] }).map((d) => d.id)).toEqual([
      'd1',
      'd2',
    ])
  })

  it('accepts an empty list', () => {
    expect(parseCustomDomains({ data: [] })).toEqual([])
  })

  it('rejects a body that is not a list', () => {
    expect(() => parseCustomDomains({ data: raw })).toThrow('Malformed custom domain response')
  })

  it('rejects a malformed item', () => {
    expect(() => parseCustomDomains({ data: [{ ...raw, name: 4 }] })).toThrow(
      'Malformed custom domain response'
    )
  })
})

describe('checkDomainName', () => {
  it('normalises case, spaces and a trailing dot', () => {
    expect(checkDomainName('  Login.Acme.FR. ')).toEqual({ ok: true, name: 'login.acme.fr' })
  })

  it.each(['a.io', 'a-b.c-d.example.com', '1a.example.com', 'xn--bcher-kva.example'])(
    'accepts %s',
    (name) => {
      expect(checkDomainName(name)).toEqual({ ok: true, name })
    }
  )

  it.each([
    ['empty', ''],
    ['blank', '   '],
    ['one label', 'localhost'],
    ['wildcard', '*.acme.fr'],
    ['wildcard inside', 'a*.acme.fr'],
    ['empty label', 'a..acme.fr'],
    ['leading dot', '.acme.fr'],
    ['leading hyphen', '-a.acme.fr'],
    ['trailing hyphen', 'a-.acme.fr'],
    ['underscore', 'a_b.acme.fr'],
    ['space', 'a b.acme.fr'],
    ['scheme', 'https://acme.fr'],
    ['path', 'acme.fr/x'],
    ['port', 'acme.fr:443'],
    ['ipv4', '192.168.0.1'],
    ['ipv6', '[::1]'],
    ['label of 64', `${'a'.repeat(64)}.fr`],
    ['name of 234', `${'a'.repeat(63)}.${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(39)}.fr`],
    ['numeric last label', '127.1'],
  ])('rejects %s', (_label, name) => {
    const result = checkDomainName(name)
    expect(result.ok).toBe(false)
  })

  it('accepts a label of 63 and a name of 233', () => {
    expect(checkDomainName(`${'a'.repeat(63)}.fr`).ok).toBe(true)
    const name = `${'a'.repeat(63)}.${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(38)}.fr`
    expect(name.length).toBe(233)
    expect(checkDomainName(name).ok).toBe(true)
  })

  it('explains the failure', () => {
    expect(checkDomainName('*.acme.fr')).toEqual({
      ok: false,
      message: 'Wildcard domains are not supported',
    })
    expect(checkDomainName('10.0.0.1')).toEqual({
      ok: false,
      message: 'Enter a domain name, not an IP address',
    })
  })
})

describe('statusLabel', () => {
  it('labels both statuses', () => {
    expect(statusLabel('verified')).toBe('Verified')
    expect(statusLabel('pending')).toBe('Waiting for DNS')
  })
})

describe('checkedLabel', () => {
  const now = Date.parse('2026-12-08T12:00:00Z')

  it('says never when there is no check', () => {
    expect(checkedLabel(null, now)).toBe('Not checked yet')
  })

  it('is relative', () => {
    expect(checkedLabel('2026-12-08T11:59:50Z', now)).toBe('Just now')
    expect(checkedLabel('2026-12-08T11:55:00Z', now)).toBe('5 min ago')
    expect(checkedLabel('2026-12-08T09:00:00Z', now)).toBe('3 h ago')
    expect(checkedLabel('2026-12-06T12:00:00Z', now)).toBe('2 d ago')
  })

  it('treats a future or invalid time as just now or unknown', () => {
    expect(checkedLabel('2026-12-08T12:00:30Z', now)).toBe('Just now')
    expect(checkedLabel('nope', now)).toBe('Unknown')
  })
})

describe('verifyFailureMessage', () => {
  it('asks to wait on 429', () => {
    expect(verifyFailureMessage(429, 'slow down')).toBe(
      'Checked a moment ago. Wait a few seconds and try again.'
    )
  })

  it('passes other messages through', () => {
    expect(verifyFailureMessage(404, 'not found')).toBe('not found')
  })
})
