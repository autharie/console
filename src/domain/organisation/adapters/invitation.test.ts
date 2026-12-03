import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { toPendingInvitations } from './invitation'

const NOW = Date.parse('2026-12-02T10:00:00Z')

const invitation = (patch: Partial<Schemas.Invitation>): Schemas.Invitation => ({
  id: 'i1',
  organisation_id: 'o1',
  email: 'a@b.c',
  created_at: '2026-11-29T10:00:00Z',
  expires_at: '2026-12-06T10:00:00Z',
  roles: [],
  ...patch,
})

describe('toPendingInvitations', () => {
  it('keeps only pending invitations', () => {
    const rows = toPendingInvitations(
      [
        invitation({ id: 'pending' }),
        invitation({ id: 'revoked', revoked_at: '2026-12-01T00:00:00Z' }),
        invitation({ id: 'accepted', accepted_at: '2026-12-01T00:00:00Z' }),
        invitation({ id: 'expired', expires_at: '2026-12-01T00:00:00Z' }),
      ],
      NOW
    )
    expect(rows.map((r) => r.id)).toEqual(['pending'])
  })

  it('formats role names, dates and the no-role fallback', () => {
    const role = { id: 'r', name: 'Developer', created_at: '', permissions: 0 }
    const [withRole] = toPendingInvitations(
      [invitation({ roles: [role, { ...role, name: 'Billing' }] })],
      NOW
    )
    expect(withRole).toMatchObject({ role: 'Developer, Billing', sent: 'Nov 29', expires: 'Dec 6' })
    const [bare] = toPendingInvitations([invitation({})], NOW)
    expect(bare.role).toBe('No role')
  })
})
