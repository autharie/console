import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import type { AnnouncementContent, Publication } from './form'
import {
  changesNothing,
  failureNotice,
  planSave,
  runSave,
  savedNotice,
  type ImageChange,
  type SaveGateway,
  type SavePlan,
} from './save'

type Announcement = Schemas.PlatformAnnouncementView

const stored = (overrides: Partial<Announcement> = {}): Announcement => ({
  id: 'ann-1',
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

const content = (overrides: Partial<AnnouncementContent> = {}): AnnouncementContent => ({
  title: 'Backups you can schedule',
  category: 'improvement',
  important: false,
  points: [{ icon: 'calendar', title: 'Pick a window', text: 'Daily or weekly.' }],
  action: null,
  audience: { kind: 'everyone' },
  expires_at: null,
  ...overrides,
})

const KEEP: ImageChange = { kind: 'keep' }
const DRAFT: Publication = { mode: 'draft' }
const file = new Blob(['png'], { type: 'image/png' })

const plan = (
  overrides: Partial<AnnouncementContent>,
  original: Announcement | null,
  publication: Publication = DRAFT,
  image: ImageChange = KEEP
) => planSave({ content: content(overrides), publication }, original, image)

describe('planSave', () => {
  it('creates a new announcement without the fields left empty', () => {
    expect(plan({}, null)).toEqual({
      content: {
        kind: 'create',
        body: {
          title: 'Backups you can schedule',
          category: 'improvement',
          important: false,
          points: [{ icon: 'calendar', title: 'Pick a window', text: 'Daily or weekly.' }],
          audience: { kind: 'everyone' },
        },
      },
      image: KEEP,
      publication: { kind: 'keep' },
    })
  })

  it('sends the image and the publication of a new announcement after it', () => {
    const made = plan({}, null, { mode: 'now' }, { kind: 'set', file })

    expect(made.image).toEqual({ kind: 'set', file })
    expect(made.publication).toEqual({ kind: 'publish', at: null })
  })

  it('patches only what changed', () => {
    const original = stored({
      action: { label: 'Open', target: { kind: 'page', page: 'deployment.backups' } },
      expires_at: '2027-01-01T00:00:00Z',
    })

    expect(
      plan(
        {
          title: 'Scheduled backups',
          action: { label: 'Open', target: { kind: 'page', page: 'deployment.backups' } },
          expires_at: '2027-01-01T00:00:00Z',
        },
        original
      ).content
    ).toEqual({ kind: 'patch', id: 'ann-1', body: { title: 'Scheduled backups' } })
  })

  it('clears a button and an end date with null', () => {
    const original = stored({
      action: { label: 'Read', target: { kind: 'url', url: 'https://autharie.fr' } },
      expires_at: '2027-01-01T00:00:00Z',
    })

    expect(plan({}, original).content).toEqual({
      kind: 'patch',
      id: 'ann-1',
      body: { action: null, expires_at: null },
    })
  })

  it('does not read the order of the organisations as a change', () => {
    const original = stored({
      audience: { kind: 'organisations', organisation_ids: ['org-1', 'org-2'] },
    })
    const reordered = plan(
      { audience: { kind: 'organisations', organisation_ids: ['org-2', 'org-1'] } },
      original
    )
    const widened = plan({ audience: { kind: 'everyone' } }, original)

    expect(changesNothing(reordered)).toBe(true)
    expect(widened.content).toEqual({
      kind: 'patch',
      id: 'ann-1',
      body: { audience: { kind: 'everyone' } },
    })
  })

  it('changes nothing for a form left as it was loaded', () => {
    const scheduled = stored({ state: 'scheduled', published_at: '2027-01-10T09:30:42Z' })

    expect(changesNothing(plan({}, stored()))).toBe(true)
    expect(
      changesNothing(plan({}, scheduled, { mode: 'schedule', at: '2027-01-10T09:30:42Z' }))
    ).toBe(true)
    expect(changesNothing(plan({}, stored({ state: 'live' }), { mode: 'now' }))).toBe(true)
  })

  it('publishes, schedules again or takes back to draft', () => {
    const scheduled = stored({ state: 'scheduled', published_at: '2027-01-10T09:30:42Z' })
    const moved: Publication = { mode: 'schedule', at: '2027-02-01T09:00:00.000Z' }

    expect(plan({}, stored(), { mode: 'now' }).publication).toEqual({ kind: 'publish', at: null })
    expect(plan({}, scheduled, { mode: 'now' }).publication).toEqual({ kind: 'publish', at: null })
    expect(plan({}, scheduled, moved).publication).toEqual({ kind: 'publish', at: moved.at })
    expect(plan({}, scheduled).publication).toEqual({ kind: 'unpublish' })
    expect(plan({}, stored({ state: 'expired' })).publication).toEqual({ kind: 'unpublish' })
  })

  it('removes an image only from an announcement that has one', () => {
    const withImage = stored({ image_path: `/announcement-images/${'a'.repeat(32)}` })

    expect(plan({}, withImage, DRAFT, { kind: 'remove' }).image).toEqual({ kind: 'remove' })
    expect(plan({}, stored(), DRAFT, { kind: 'remove' }).image).toEqual(KEEP)
    expect(plan({}, null, DRAFT, { kind: 'remove' }).image).toEqual(KEEP)
  })
})

function recording(failing: keyof SaveGateway | null = null) {
  const calls: string[] = []
  const step =
    (name: keyof SaveGateway, patch: Partial<Announcement> = {}) =>
    async () => {
      calls.push(name)
      if (name === failing) throw new Error(`${name} refused`)
      return stored(patch)
    }
  const gateway: SaveGateway = {
    create: step('create'),
    update: step('update', { title: 'Scheduled backups' }),
    setImage: step('setImage', { image_path: `/announcement-images/${'a'.repeat(32)}` }),
    removeImage: step('removeImage'),
    publish: step('publish', { state: 'live' }),
    unpublish: step('unpublish'),
  }
  return { calls, gateway }
}

const full = plan({}, null, { mode: 'now' }, { kind: 'set', file })

describe('runSave', () => {
  it('writes the announcement, then its image, then its publication', async () => {
    const { calls, gateway } = recording()

    const outcome = await runSave(full, gateway)

    expect(calls).toEqual(['create', 'setImage', 'publish'])
    expect(outcome.failed).toBeNull()
    expect(outcome.saved?.state).toBe('live')
  })

  it('skips the steps that have nothing to do', async () => {
    const { calls, gateway } = recording()

    await runSave(
      { content: { kind: 'keep', id: 'ann-1' }, image: KEEP, publication: { kind: 'unpublish' } },
      gateway
    )

    expect(calls).toEqual(['unpublish'])
  })

  it('spec-ann2-25 keeps the draft when the image is refused, and stops there', async () => {
    const { calls, gateway } = recording('setImage')

    const outcome = await runSave(full, gateway)

    expect(calls).toEqual(['create', 'setImage'])
    expect(outcome.saved).toMatchObject({ id: 'ann-1', state: 'draft' })
    expect(outcome.failed?.step).toBe('image')
    expect(failureNotice(full, 'image', 'setImage refused')).toBe(
      'Saved as a draft, but the image was not sent: setImage refused'
    )
  })

  it('saves nothing when the announcement itself is refused', async () => {
    const { calls, gateway } = recording('create')

    const outcome = await runSave(full, gateway)

    expect(calls).toEqual(['create'])
    expect(outcome).toMatchObject({ saved: null, failed: { step: 'content' } })
  })

  it('keeps the text and the image when the publication is refused', async () => {
    const { gateway } = recording('publish')

    const outcome = await runSave(full, gateway)

    expect(outcome.saved?.image_path).toBe(`/announcement-images/${'a'.repeat(32)}`)
    expect(outcome.failed?.step).toBe('publication')
  })
})

describe('notices', () => {
  const edit = (publication: SavePlan['publication']): SavePlan => ({
    content: { kind: 'patch', id: 'ann-1', body: { title: 'Scheduled backups' } },
    image: KEEP,
    publication,
  })

  it('says what a save did', () => {
    expect(savedNotice(plan({}, null))).toBe('Draft created')
    expect(savedNotice(edit({ kind: 'keep' }))).toBe('Announcement saved')
    expect(savedNotice(edit({ kind: 'publish', at: null }))).toBe('Announcement published')
    expect(savedNotice(edit({ kind: 'publish', at: '2027-01-10T09:00:00Z' }))).toBe(
      'Announcement scheduled'
    )
    expect(savedNotice(edit({ kind: 'unpublish' }))).toBe('Announcement back to draft')
  })

  it('names the step that failed', () => {
    expect(failureNotice(full, 'content', 'title: too long')).toBe('Not saved: title: too long')
    expect(failureNotice(edit({ kind: 'publish', at: null }), 'publication', 'conflict')).toBe(
      'Saved, but the publication did not change: conflict'
    )
  })
})
