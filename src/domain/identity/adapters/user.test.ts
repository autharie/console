import { describe, expect, it } from 'vitest'

import { parseUserPage, type UserSummary } from './iam-result'
import { toUser } from './user'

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
})
