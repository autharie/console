import { describe, expect, it } from 'vitest'

import {
  parsePasswordReset,
  parseRevoked,
  parseUserCreated,
  parseUserDetail,
  parseUserPage,
  type UserSummary,
} from './iam-result'
import { toUser, toUserView } from './user'

const summary = (patch: Partial<UserSummary> = {}): UserSummary => ({
  id: 'u1',
  username: 'ann',
  email: 'ann@example.com',
  firstname: 'Ann',
  lastname: 'Lee',
  enabled: true,
  emailVerified: true,
  createdAt: '2026-10-23T10:00:00Z',
  ...patch,
})

describe('users', () => {
  it('parses the page the operator seals', () => {
    const page = parseUserPage({
      items: [
        {
          id: 'u1',
          username: 'ann',
          email: '',
          firstname: '',
          lastname: '',
          enabled: true,
          email_verified: false,
          created_at: '2026-10-23T10:00:00Z',
        },
      ],
      next_page: 2,
    })

    expect(page.nextPage).toBe(2)
    expect(page.items[0]).toMatchObject({ username: 'ann', emailVerified: false })
  })

  it('refuses a page that is not one', () => {
    expect(() => parseUserPage({ items: [{ id: 'u1' }] })).toThrow()
    expect(() => parseUserPage('nope')).toThrow()
  })

  it('shows the full name, else the username', () => {
    expect(toUser(summary()).name).toBe('Ann Lee')
    expect(toUser(summary({ firstname: '', lastname: '' })).name).toBe('ann')
  })

  it('maps the state of the account to a status', () => {
    expect(toUser(summary()).statusLabel).toBe('Active')
    expect(toUser(summary({ emailVerified: false })).status).toBe('wa')
    expect(toUser(summary({ enabled: false, emailVerified: false }))).toMatchObject({
      status: 'er',
      statusLabel: 'Disabled',
    })
  })

  it('does not invent what FerrisKey does not report', () => {
    const user = toUser(summary({ email: '' }))

    expect(user).toMatchObject({ email: '—', mfa: '—', lastSignIn: '—', created: '2026-10-23' })
  })

  it('parses a user detail with its sessions', () => {
    const detail = parseUserDetail({
      ...{
        id: 'u1',
        username: 'ann',
        email: 'ann@example.com',
        firstname: '',
        lastname: '',
        enabled: true,
        email_verified: true,
        created_at: '2026-10-23T10:00:00Z',
      },
      required_actions: ['update_password'],
      sessions: [
        {
          id: 's1',
          ip_address: '10.0.0.1',
          user_agent: 'Firefox',
          created_at: '2026-12-01T08:00:00Z',
          last_seen_at: '2026-12-03T09:30:12Z',
        },
      ],
    })

    const view = toUserView(detail)

    expect(view.requiredActions).toEqual(['update_password'])
    expect(view.sessions[0]).toMatchObject({ device: 'Firefox', lastSeen: '2026-12-03 09:30' })
    expect(view.user.lastSignIn).toBe('2026-12-03 09:30')
  })

  it('refuses a detail without sessions', () => {
    expect(() => parseUserDetail({ id: 'u1' })).toThrow()
  })

  it('reads the results of the write operations', () => {
    expect(parseUserCreated({ id: 'u1', username: 'ann', temporary_password: 'Pw1' })).toEqual({
      id: 'u1',
      username: 'ann',
      temporaryPassword: 'Pw1',
    })
    expect(parsePasswordReset({ id: 'u1', temporary_password: 'Pw2' }).temporaryPassword).toBe(
      'Pw2'
    )
    expect(parseRevoked({ id: 'u1', revoked: 2 }).revoked).toBe(2)
    expect(() => parseRevoked({ id: 'u1', revoked: -1 })).toThrow()
    expect(() => parseUserCreated({ id: 'u1' })).toThrow()
  })
})
