import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import {
  MAX_IMAGE_BYTES,
  formOf,
  fromLocalInput,
  imageProblem,
  movePoint,
  pointField,
  previewContent,
  toLocalInput,
  validateAnnouncement,
  type AnnouncementForm,
  type PointDraft,
} from './form'

type Announcement = Schemas.PlatformAnnouncementView

const NOW = new Date('2026-12-08T12:00:00Z')
const HOUR = 3_600_000

const inHours = (hours: number) => new Date(NOW.getTime() + hours * HOUR).toISOString()
const typedInHours = (hours: number) => toLocalInput(inHours(hours))

const point = (overrides: Partial<PointDraft> = {}): PointDraft => ({
  key: 'a',
  icon: 'calendar',
  title: 'Pick a window',
  text: 'Daily or weekly.',
  ...overrides,
})

const form = (overrides: Partial<AnnouncementForm> = {}): AnnouncementForm => ({
  ...formOf(null),
  title: 'Backups you can schedule',
  points: [point()],
  ...overrides,
})

const stored = (overrides: Partial<Announcement> = {}): Announcement => ({
  id: '3f2a9c1b-0000-4000-8000-000000000000',
  title: 'Backups you can schedule',
  category: 'improvement',
  important: false,
  points: [{ icon: 'calendar', title: 'Pick a window', text: 'Daily or weekly.' }],
  audience: { kind: 'everyone' },
  state: 'draft',
  stats: { views: 0, clicks: 0 },
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
  ...overrides,
})

const check = (overrides: Partial<AnnouncementForm>, original: Announcement | null = null) =>
  validateAnnouncement(form(overrides), { now: NOW, original })

const errorsOf = (overrides: Partial<AnnouncementForm>, original: Announcement | null = null) => {
  const result = check(overrides, original)
  return 'errors' in result ? result.errors : {}
}

const valueOf = (overrides: Partial<AnnouncementForm>, original: Announcement | null = null) => {
  const result = check(overrides, original)
  if ('errors' in result) throw new Error(JSON.stringify(result.errors))
  return result.value
}

describe('validateAnnouncement', () => {
  it('writes a trimmed draft for everyone', () => {
    expect(
      valueOf({
        title: '  Backups you can schedule  ',
        points: [point({ title: ' Pick a window ', text: ' Daily or weekly. ' })],
      })
    ).toEqual({
      content: {
        title: 'Backups you can schedule',
        category: 'new',
        important: false,
        points: [{ icon: 'calendar', title: 'Pick a window', text: 'Daily or weekly.' }],
        action: null,
        audience: { kind: 'everyone' },
        expires_at: null,
      },
      publication: { mode: 'draft' },
    })
  })

  it('spec-ann2-24 names every empty field of a blank form', () => {
    const result = validateAnnouncement(formOf(null), { now: NOW, original: null })

    expect(result).toEqual({
      errors: {
        title: 'A title is required.',
        [pointField(0, 'title')]: 'A title is required.',
        [pointField(0, 'text')]: 'Some text is required.',
      },
    })
  })

  it('spec-ann2-24 refuses an announcement without a point, or with seven', () => {
    expect(errorsOf({ points: [] })).toEqual({ points: 'Add at least one point.' })
    expect(
      errorsOf({ points: Array.from({ length: 7 }, (_, index) => point({ key: `${index}` })) })
    ).toEqual({ points: 'Use 6 points or fewer.' })
  })

  it('spec-ann2-24 refuses a text past its bound', () => {
    expect(errorsOf({ title: 'a'.repeat(121) })).toEqual({ title: 'Use 120 characters or fewer.' })
    expect(
      errorsOf({ points: [point(), point({ title: 'a'.repeat(61), text: 'a'.repeat(241) })] })
    ).toEqual({
      [pointField(1, 'title')]: 'Use 60 characters or fewer.',
      [pointField(1, 'text')]: 'Use 240 characters or fewer.',
    })
    expect(errorsOf({ title: 'é'.repeat(120) })).toEqual({})
  })

  it('spec-ann2-24 refuses a schedule without a date or in the past', () => {
    expect(errorsOf({ publication: 'schedule' })).toEqual({ publishAt: 'Pick a date and time.' })
    expect(errorsOf({ publication: 'schedule', publishAt: typedInHours(-1) })).toEqual({
      publishAt: 'Pick a date in the future.',
    })
    expect(valueOf({ publication: 'schedule', publishAt: typedInHours(2) }).publication).toEqual({
      mode: 'schedule',
      at: inHours(2),
    })
  })

  it('spec-ann2-24 refuses an audience of organisations with none picked', () => {
    expect(errorsOf({ audienceKind: 'organisations' })).toEqual({
      organisations: 'Pick at least one organisation.',
    })
    expect(
      valueOf({ audienceKind: 'organisations', organisationIds: ['org-1'] }).content.audience
    ).toEqual({ kind: 'organisations', organisation_ids: ['org-1'] })
  })

  it('forgets the organisations picked before the audience went back to everyone', () => {
    expect(
      valueOf({ audienceKind: 'everyone', organisationIds: ['org-1'] }).content.audience
    ).toEqual({ kind: 'everyone' })
  })

  it('asks a button for a label and a place to go', () => {
    expect(errorsOf({ actionKind: 'url' })).toEqual({
      actionLabel: 'A label is required.',
      actionUrl: 'Use an absolute https:// link.',
    })
    expect(
      errorsOf({ actionKind: 'url', actionLabel: 'a'.repeat(31), actionUrl: 'http://autharie.fr' })
    ).toEqual({
      actionLabel: 'Use 30 characters or fewer.',
      actionUrl: 'Use an absolute https:// link.',
    })
    expect(
      errorsOf({ actionKind: 'page', actionLabel: 'Open', actionPage: 'platform.offers' })
    ).toEqual({ actionPage: 'Pick a page.' })
  })

  it('writes a button to a link or to a console page', () => {
    expect(
      valueOf({ actionKind: 'url', actionLabel: ' Read ', actionUrl: ' https://autharie.fr/blog ' })
        .content.action
    ).toEqual({ label: 'Read', target: { kind: 'url', url: 'https://autharie.fr/blog' } })
    expect(
      valueOf({ actionKind: 'page', actionLabel: 'Open', actionPage: 'deployment.backups' }).content
        .action
    ).toEqual({ label: 'Open', target: { kind: 'page', page: 'deployment.backups' } })
    expect(
      valueOf({ actionKind: 'none', actionLabel: 'Open', actionUrl: 'nope' }).content.action
    ).toBeNull()
  })

  it('refuses an end date in the past or before the publication', () => {
    expect(errorsOf({ expiresAt: typedInHours(-1) })).toEqual({
      expiresAt: 'Pick a date in the future.',
    })
    expect(
      errorsOf({
        publication: 'schedule',
        publishAt: typedInHours(48),
        expiresAt: typedInHours(24),
      })
    ).toEqual({ expiresAt: 'The end date must come after the publication date.' })
    expect(valueOf({ expiresAt: typedInHours(24) }).content.expires_at).toBe(inHours(24))
  })

  it('keeps the stored instant of a date left as it was', () => {
    const scheduled = stored({ state: 'scheduled', published_at: '2027-01-10T09:30:42Z' })
    const expired = stored({
      state: 'expired',
      published_at: '2026-11-01T09:00:00Z',
      expires_at: '2026-11-20T09:30:42Z',
    })

    expect(valueOf(formOf(scheduled), scheduled).publication).toEqual({
      mode: 'schedule',
      at: '2027-01-10T09:30:42Z',
    })
    expect(valueOf(formOf(expired), expired).content.expires_at).toBe('2026-11-20T09:30:42Z')
  })
})

describe('formOf', () => {
  it('starts a new announcement as a draft for everyone with one empty point', () => {
    expect(formOf(null)).toMatchObject({
      title: '',
      category: 'new',
      important: false,
      points: [{ icon: 'sparkles', title: '', text: '' }],
      actionKind: 'none',
      audienceKind: 'everyone',
      organisationIds: [],
      expiresAt: '',
      publication: 'draft',
      publishAt: '',
    })
  })

  it('reads a stored announcement back into the fields', () => {
    const loaded = formOf(
      stored({
        important: true,
        action: { label: 'Open', target: { kind: 'page', page: 'deployment.backups' } },
        audience: { kind: 'organisations', organisation_ids: ['org-1', 'org-2'] },
        state: 'live',
        published_at: '2026-12-02T10:00:00Z',
        expires_at: inHours(24),
      })
    )

    expect(loaded).toMatchObject({
      category: 'improvement',
      important: true,
      actionKind: 'page',
      actionLabel: 'Open',
      actionPage: 'deployment.backups',
      audienceKind: 'organisations',
      organisationIds: ['org-1', 'org-2'],
      expiresAt: typedInHours(24),
      publication: 'now',
      publishAt: '',
    })
    expect(new Set(loaded.points.map((each) => each.key)).size).toBe(loaded.points.length)
  })

  it('opens a scheduled announcement on its date', () => {
    const loaded = formOf(stored({ state: 'scheduled', published_at: inHours(48) }))

    expect(loaded.publication).toBe('schedule')
    expect(loaded.publishAt).toBe(typedInHours(48))
  })
})

describe('local dates', () => {
  it('reads back the instant it shows, to the minute', () => {
    expect(fromLocalInput(toLocalInput('2027-01-10T09:30:42Z'))?.toISOString()).toBe(
      '2027-01-10T09:30:00.000Z'
    )
  })

  it('reads nothing from an empty or broken value', () => {
    expect(toLocalInput(null)).toBe('')
    expect(toLocalInput('yesterday')).toBe('')
    expect(fromLocalInput('')).toBeNull()
    expect(fromLocalInput('2027-13-45T99:99')).toBeNull()
  })
})

describe('imageProblem', () => {
  it('accepts PNG, JPEG and WebP up to 2 MB', () => {
    expect(imageProblem({ type: 'image/png', size: MAX_IMAGE_BYTES })).toBeNull()
    expect(imageProblem({ type: 'image/jpeg', size: 10 })).toBeNull()
    expect(imageProblem({ type: 'image/webp', size: 10 })).toBeNull()
  })

  it('refuses another format or a heavier file', () => {
    expect(imageProblem({ type: 'image/svg+xml', size: 10 })).toBe('Use a PNG, JPEG or WebP image.')
    expect(imageProblem({ type: 'image/png', size: MAX_IMAGE_BYTES + 1 })).toBe(
      'Use an image of 2 MB or less.'
    )
  })
})

describe('movePoint', () => {
  const points = ['a', 'b', 'c'].map((key) => point({ key }))
  const keys = (moved: PointDraft[]) => moved.map((each) => each.key)

  it('swaps a point with its neighbour', () => {
    expect(keys(movePoint(points, 0, 1))).toEqual(['b', 'a', 'c'])
    expect(keys(movePoint(points, 2, -1))).toEqual(['a', 'c', 'b'])
  })

  it('leaves the first and the last where they are', () => {
    expect(movePoint(points, 0, -1)).toBe(points)
    expect(movePoint(points, 2, 1)).toBe(points)
  })
})

describe('previewContent', () => {
  const here = { orgId: 'org-1', deploymentId: '', realmId: '' }
  const preview = (
    overrides: Partial<AnnouncementForm>,
    pickedImage?: string | null,
    original: Announcement | null = null
  ) =>
    previewContent(form(overrides), {
      original,
      pickedImage,
      here,
      apiUrl: 'https://api.autharie.fr',
      now: NOW,
    })

  it('spec-ann2-23 shows the fields as they stand', () => {
    expect(
      preview({
        category: 'fix',
        actionKind: 'page',
        actionLabel: 'Open deployments',
        actionPage: 'organisation.deployments',
      })
    ).toEqual({
      title: 'Backups you can schedule',
      category: 'fix',
      imageUrl: null,
      date: 'Dec 8',
      points: [{ icon: 'calendar', title: 'Pick a window', text: 'Daily or weekly.' }],
      action: {
        label: 'Open deployments',
        href: '/o/org-1/deployments',
        target: { to: '/o/$orgId/deployments', params: { orgId: 'org-1' } },
      },
    })
  })

  it('leaves out what is not written yet', () => {
    const content = preview({
      title: ' ',
      points: [point(), point({ key: 'b', title: '', text: ' ' })],
      actionKind: 'url',
      actionUrl: 'https://autharie.fr',
    })

    expect(content.title).toBe('Untitled announcement')
    expect(content.points).toHaveLength(1)
    expect(content.action).toBeNull()
  })

  it('shows the picked image, the stored one, or none once removed', () => {
    const original = stored({ image_path: `/announcement-images/${'a'.repeat(32)}` })

    expect(preview({}, undefined, original).imageUrl).toBe(
      `https://api.autharie.fr/announcement-images/${'a'.repeat(32)}`
    )
    expect(preview({}, 'blob:local', original).imageUrl).toBe('blob:local')
    expect(preview({}, null, original).imageUrl).toBeNull()
  })

  it('dates the card on the schedule', () => {
    const publishAt = toLocalInput('2027-01-10T12:00:00Z')

    expect(preview({ publication: 'schedule', publishAt }).date).toBe('Jan 10')
  })
})
