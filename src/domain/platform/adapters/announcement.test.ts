import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import {
  ANNOUNCEMENT_STATE,
  audienceLabel,
  canPublish,
  canUnpublish,
  deleteNotice,
  publicationHint,
  publicationOptions,
  publishNotice,
  saveLabel,
  unpublishNotice,
} from './announcement'

const announcement = (
  overrides: Partial<Schemas.PlatformAnnouncementView> = {}
): Schemas.PlatformAnnouncementView => ({
  id: '3f2a9c1b-0000-4000-8000-000000000000',
  title: 'Title',
  category: 'new',
  important: false,
  points: [{ icon: 'star', title: 'A point', text: 'What changed.' }],
  audience: { kind: 'everyone' },
  state: 'draft',
  stats: { views: 0, clicks: 0 },
  created_at: '2026-12-07T10:00:00Z',
  updated_at: '2026-12-07T10:00:00Z',
  ...overrides,
})

const organisations = (count: number): Schemas.AnnouncementAudience => ({
  kind: 'organisations',
  organisation_ids: Array.from({ length: count }, (_, index) => `org-${index}`),
})

describe('announcement list', () => {
  it('spec-ann2-26 names the audience by its size', () => {
    expect(audienceLabel({ kind: 'everyone' })).toBe('Everyone')
    expect(audienceLabel(organisations(1))).toBe('1 organisation')
    expect(audienceLabel(organisations(3))).toBe('3 organisations')
    expect(audienceLabel(organisations(0))).toBe('Nobody')
  })

  it('spec-ann2-26 has a label for every state', () => {
    expect(Object.values(ANNOUNCEMENT_STATE).map((state) => state.label)).toEqual([
      'Draft',
      'Scheduled',
      'Live',
      'Expired',
    ])
  })

  it('offers Publish on a draft and a scheduled announcement, Unpublish on all but a draft', () => {
    const states = ['draft', 'scheduled', 'live', 'expired'] as const

    expect(states.filter((state) => canPublish(announcement({ state })))).toEqual([
      'draft',
      'scheduled',
    ])
    expect(states.filter((state) => canUnpublish(announcement({ state })))).toEqual([
      'scheduled',
      'live',
      'expired',
    ])
  })

  it('says who will see an announcement before it is published', () => {
    expect(publishNotice(announcement())).toBe(
      "Every user will see it in What's new. You can take it back to draft."
    )
    expect(publishNotice(announcement({ audience: organisations(2), important: true }))).toBe(
      "The members of 2 organisations will see it in What's new. It also opens in a dialog the next time they load the console. You can take it back to draft."
    )
    expect(publishNotice(announcement({ audience: organisations(0) }))).toContain('Nobody')
  })

  it('says what unpublishing and deleting take away', () => {
    expect(unpublishNotice(announcement({ state: 'scheduled' }))).toContain('will not be published')
    expect(unpublishNotice(announcement({ state: 'live' }))).toContain('disappears for every user')
    expect(deleteNotice(announcement({ state: 'live' }))).toContain('disappears for every user')
    expect(deleteNotice(announcement())).toContain('The announcement is removed')
  })
})

describe('announcement editor', () => {
  const values = (stored: Schemas.PlatformAnnouncementView | null) =>
    publicationOptions(stored).map((option) => option.value)

  it('offers a schedule only before users received the announcement', () => {
    expect(values(null)).toEqual(['draft', 'now', 'schedule'])
    expect(values(announcement({ state: 'scheduled' }))).toEqual(['draft', 'now', 'schedule'])
    expect(values(announcement({ state: 'live' }))).toEqual(['now', 'draft'])
    expect(values(announcement({ state: 'expired' }))).toEqual(['now', 'draft'])
  })

  it('names the save after what it does to the publication', () => {
    expect(saveLabel('draft', null)).toBe('Save draft')
    expect(saveLabel('now', null)).toBe('Save and publish')
    expect(saveLabel('schedule', announcement())).toBe('Save and schedule')
    expect(saveLabel('now', announcement({ state: 'live' }))).toBe('Save')
    expect(saveLabel('draft', announcement({ state: 'live' }))).toBe('Save as draft')
  })

  it('says what leaving the publication as it is means', () => {
    expect(publicationHint('draft', null)).toBe('It stays here until you publish it.')
    expect(publicationHint('draft', announcement({ state: 'live' }))).toContain(
      'disappears for every user'
    )
    expect(publicationHint('now', announcement({ state: 'live' }))).toContain('stays published')
    expect(
      publicationHint('now', announcement({ state: 'expired', expires_at: '2026-11-20T09:00:00Z' }))
    ).toContain('Nov 20')
  })
})
