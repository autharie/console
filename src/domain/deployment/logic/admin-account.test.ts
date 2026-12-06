import { describe, expect, it } from 'vitest'

import type { UserSummary } from '@/domain/identity/adapters/iam-result'
import { NOT_OPENED } from '@/lib/sealing'

import {
  adminConsoleUrl,
  forgetCreated,
  holdsAccount,
  isServing,
  parseAdminAccount,
  rememberCreated,
  wasJustCreated,
} from './admin-account'

function memoryStorage(): Storage {
  const values = new Map<string, string>()
  return {
    get length() {
      return values.size
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => void values.delete(key),
    setItem: (key, value) => void values.set(key, value),
  }
}

const brokenStorage = (): Storage => ({
  ...memoryStorage(),
  getItem: () => {
    throw new Error('blocked')
  },
  setItem: () => {
    throw new Error('blocked')
  },
})

const user = (username: string, email: string): UserSummary => ({
  id: username,
  username,
  email,
  firstname: '',
  lastname: '',
  enabled: true,
  emailVerified: true,
  createdAt: '',
})

describe('parseAdminAccount', () => {
  it('reads the username and the password the data plane answered', () => {
    expect(parseAdminAccount({ username: 'alice@acme.test', password: 'Tmp123abc' })).toEqual({
      username: 'alice@acme.test',
      password: 'Tmp123abc',
    })
  })

  it('refuses the client credentials of admin_access.issue', () => {
    expect(() => parseAdminAccount({ client_id: 'autharie-admin', client_secret: 's' })).toThrow(
      NOT_OPENED
    )
  })

  it('refuses a value that is not an object', () => {
    expect(() => parseAdminAccount('alice')).toThrow(NOT_OPENED)
  })
})

describe('holdsAccount', () => {
  it('finds the caller by username, ignoring case', () => {
    expect(holdsAccount([user('Alice@Acme.test', '')], 'alice@acme.test')).toBe(true)
  })

  it('finds the caller by email', () => {
    expect(holdsAccount([user('alice', 'alice@acme.test')], 'alice@acme.test')).toBe(true)
  })

  it('does not take a user whose name only contains the email', () => {
    expect(holdsAccount([user('alice@acme.test.evil', '')], 'alice@acme.test')).toBe(false)
  })

  it('never matches an unknown caller email', () => {
    expect(holdsAccount([user('', '')], '')).toBe(false)
  })
})

describe('isServing', () => {
  it('holds for a deployment that is up', () => {
    expect(isServing('successful')).toBe(true)
    expect(isServing('upgrade_required')).toBe(true)
  })

  it('does not hold while the deployment is created, stopped or failed', () => {
    for (const status of ['pending', 'in_progress', 'stopped', 'failed'] as const) {
      expect(isServing(status)).toBe(false)
    }
    expect(isServing(undefined)).toBe(false)
  })
})

describe('adminConsoleUrl', () => {
  it('points at the deployment host over https', () => {
    expect(adminConsoleUrl('auth.acme.test')).toBe('https://auth.acme.test')
  })

  it('is empty while the host is not known', () => {
    expect(adminConsoleUrl('')).toBe('')
  })
})

describe('created deployments', () => {
  it('remembers a deployment until it is forgotten', () => {
    const storage = memoryStorage()

    rememberCreated('d1', storage)
    rememberCreated('d2', storage)
    forgetCreated('d1', storage)

    expect(wasJustCreated('d1', storage)).toBe(false)
    expect(wasJustCreated('d2', storage)).toBe(true)
  })

  it('treats a blocked storage as nothing remembered', () => {
    const storage = brokenStorage()

    rememberCreated('d1', storage)
    forgetCreated('d1', storage)

    expect(wasJustCreated('d1', storage)).toBe(false)
  })
})
