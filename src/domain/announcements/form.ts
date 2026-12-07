import type { Schemas } from '@/api/api.client'
import { formatShortDate } from '@/domain/shared/adapters/date'

import { imageUrlOf, isHttpsUrl, toCardAction, type CardContent } from './card'
import { CONSOLE_PAGES, type PageIds } from './console-page'

type Announcement = Schemas.PlatformAnnouncementView

export type PointDraft = {
  key: string
  icon: Schemas.AnnouncementIcon
  title: string
  text: string
}

export type ActionKind = 'none' | 'url' | 'page'
export type PublicationMode = 'draft' | 'now' | 'schedule'

/** Dates are held as a `datetime-local` input shows them: local time, to the minute. */
export type AnnouncementForm = {
  title: string
  category: Schemas.AnnouncementCategory
  important: boolean
  points: PointDraft[]
  actionKind: ActionKind
  actionLabel: string
  actionUrl: string
  actionPage: string
  audienceKind: Schemas.AnnouncementAudience['kind']
  organisationIds: string[]
  expiresAt: string
  publication: PublicationMode
  publishAt: string
}

export type FieldErrors = Record<string, string>

export type Publication = { mode: 'draft' } | { mode: 'now' } | { mode: 'schedule'; at: string }

export type AnnouncementContent = Required<Schemas.CreateAnnouncementRequest>

export type ValidAnnouncement = { content: AnnouncementContent; publication: Publication }

export type AnnouncementResult = { value: ValidAnnouncement } | { errors: FieldErrors }

export const MAX_TITLE = 120
export const MAX_POINTS = 6
export const MAX_POINT_TITLE = 60
export const MAX_POINT_TEXT = 240
export const MAX_ACTION_LABEL = 30
export const MAX_LINK = 500
export const MAX_ORGANISATIONS = 200
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']

export const IMAGE_ACCEPT = IMAGE_TYPES.join(',')

export const pointField = (index: number, part: 'title' | 'text') => `points.${index}.${part}`

let pointCount = 0

export const newPoint = (): PointDraft => ({
  key: `point-${pointCount++}`,
  icon: 'sparkles',
  title: '',
  text: '',
})

export function movePoint(points: PointDraft[], index: number, by: -1 | 1): PointDraft[] {
  const to = index + by
  const moved = points[index]
  const swapped = points[to]
  if (!moved || !swapped) return points
  const next = [...points]
  next[index] = swapped
  next[to] = moved
  return next
}

const pad = (value: number) => String(value).padStart(2, '0')

export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function fromLocalInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export const isPublished = (announcement: Pick<Announcement, 'state'> | null) =>
  announcement?.state === 'live' || announcement?.state === 'expired'

const publicationOf = (announcement: Announcement | null): PublicationMode => {
  if (isPublished(announcement)) return 'now'
  return announcement?.state === 'scheduled' ? 'schedule' : 'draft'
}

export function formOf(announcement: Announcement | null): AnnouncementForm {
  const target = announcement?.action?.target
  const audience = announcement?.audience
  return {
    title: announcement?.title ?? '',
    category: announcement?.category ?? 'new',
    important: announcement?.important ?? false,
    points: announcement?.points.map((point) => ({ ...newPoint(), ...point })) ?? [newPoint()],
    actionKind: target?.kind ?? 'none',
    actionLabel: announcement?.action?.label ?? '',
    actionUrl: target?.kind === 'url' ? target.url : '',
    actionPage: target?.kind === 'page' ? target.page : '',
    audienceKind: audience?.kind ?? 'everyone',
    organisationIds: audience?.kind === 'organisations' ? [...audience.organisation_ids] : [],
    expiresAt: toLocalInput(announcement?.expires_at),
    publication: publicationOf(announcement),
    publishAt: announcement?.state === 'scheduled' ? toLocalInput(announcement.published_at) : '',
  }
}

export function imageProblem(file: { size: number; type: string }): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return 'Use a PNG, JPEG or WebP image.'
  if (file.size > MAX_IMAGE_BYTES) return 'Use an image of 2 MB or less.'
  return null
}

const length = (value: string) => [...value].length

const tooLong = (max: number) => `Use ${max} characters or fewer.`

const required = (value: string, max: number, missing: string) => {
  if (!value) return missing
  return length(value) > max ? tooLong(max) : undefined
}

function actionOf(form: AnnouncementForm): Schemas.AnnouncementAction | null {
  const label = form.actionLabel.trim()
  if (form.actionKind === 'url') {
    return { label, target: { kind: 'url', url: form.actionUrl.trim() } }
  }
  if (form.actionKind === 'page') return { label, target: { kind: 'page', page: form.actionPage } }
  return null
}

const audienceOf = (form: AnnouncementForm): Schemas.AnnouncementAudience =>
  form.audienceKind === 'everyone'
    ? { kind: 'everyone' }
    : { kind: 'organisations', organisation_ids: form.organisationIds }

type Moment = { at: Date; iso: string; typed: boolean }

/**
 * A date left as it was loaded keeps the stored instant, seconds included, so it is not
 * read as a change and not held to the rules of a date being written.
 */
function momentOf(value: string, stored: string | null | undefined): Moment | null {
  if (stored && value === toLocalInput(stored)) {
    return { at: new Date(stored), iso: stored, typed: false }
  }
  const at = fromLocalInput(value)
  return at ? { at, iso: at.toISOString(), typed: true } : null
}

type Context = { now: Date; original: Announcement | null }

export function validateAnnouncement(
  form: AnnouncementForm,
  { now, original }: Context
): AnnouncementResult {
  const errors: FieldErrors = {}
  const report = (field: string, message: string | undefined) => {
    if (message) errors[field] = message
  }

  const title = form.title.trim()
  report('title', required(title, MAX_TITLE, 'A title is required.'))

  const points = form.points.map(({ icon, title, text }) => ({
    icon,
    title: title.trim(),
    text: text.trim(),
  }))
  if (points.length === 0) report('points', 'Add at least one point.')
  if (points.length > MAX_POINTS) report('points', `Use ${MAX_POINTS} points or fewer.`)
  points.forEach((point, index) => {
    report(
      pointField(index, 'title'),
      required(point.title, MAX_POINT_TITLE, 'A title is required.')
    )
    report(
      pointField(index, 'text'),
      required(point.text, MAX_POINT_TEXT, 'Some text is required.')
    )
  })

  const action = actionOf(form)
  if (action) {
    report('actionLabel', required(action.label, MAX_ACTION_LABEL, 'A label is required.'))
    if (action.target.kind === 'url') {
      const { url } = action.target
      if (!isHttpsUrl(url)) report('actionUrl', 'Use an absolute https:// link.')
      else if (length(url) > MAX_LINK) report('actionUrl', tooLong(MAX_LINK))
    } else {
      const { page } = action.target
      if (!CONSOLE_PAGES.some((known) => known.slug === page)) report('actionPage', 'Pick a page.')
    }
  }

  const audience = audienceOf(form)
  if (audience.kind === 'organisations') {
    const count = audience.organisation_ids.length
    if (count === 0) report('organisations', 'Pick at least one organisation.')
    if (count > MAX_ORGANISATIONS) {
      report('organisations', `Pick ${MAX_ORGANISATIONS} organisations or fewer.`)
    }
  }

  let publication: Publication = { mode: form.publication === 'now' ? 'now' : 'draft' }
  let publishedAt = isPublished(original) && original?.published_at ? original.published_at : null
  if (form.publication === 'schedule') {
    const stored = original?.state === 'scheduled' ? original.published_at : null
    const moment = momentOf(form.publishAt, stored)
    if (!moment) report('publishAt', 'Pick a date and time.')
    else if (moment.typed && moment.at <= now) report('publishAt', 'Pick a date in the future.')
    else {
      publication = { mode: 'schedule', at: moment.iso }
      publishedAt = moment.iso
    }
  } else if (form.publication === 'draft') {
    publishedAt = null
  }

  let expiresAt: string | null = null
  if (form.expiresAt) {
    const moment = momentOf(form.expiresAt, original?.expires_at)
    if (!moment) report('expiresAt', 'Pick a date and time, or clear the field.')
    else if (moment.typed && moment.at <= now) report('expiresAt', 'Pick a date in the future.')
    else if (publishedAt && moment.at <= new Date(publishedAt)) {
      report('expiresAt', 'The end date must come after the publication date.')
    } else expiresAt = moment.iso
  }

  if (Object.keys(errors).length > 0) return { errors }

  return {
    value: {
      content: {
        title,
        category: form.category,
        important: form.important,
        points,
        action,
        audience,
        expires_at: expiresAt,
      },
      publication,
    },
  }
}

type Preview = {
  original: Announcement | null
  pickedImage: string | null | undefined
  here: PageIds
  apiUrl: string
  now: Date
}

/**
 * What the card shows for the form as it stands. `pickedImage` is a local address for a
 * file not sent yet, `null` for an image being removed, `undefined` to keep the stored one.
 */
export function previewContent(form: AnnouncementForm, preview: Preview): CardContent {
  const { original, pickedImage, here, apiUrl, now } = preview
  const action = actionOf(form)
  const scheduled = form.publication === 'schedule' ? fromLocalInput(form.publishAt) : null
  const published =
    form.publication === 'now' && isPublished(original) ? original?.published_at : null
  return {
    title: form.title.trim() || 'Untitled announcement',
    category: form.category,
    imageUrl: pickedImage === undefined ? imageUrlOf(original?.image_path, apiUrl) : pickedImage,
    date: formatShortDate(scheduled?.toISOString() ?? published ?? now.toISOString()),
    points: form.points
      .map(({ icon, title, text }) => ({ icon, title: title.trim(), text: text.trim() }))
      .filter((point) => point.title || point.text),
    action: action?.label ? toCardAction(action, here) : null,
  }
}
