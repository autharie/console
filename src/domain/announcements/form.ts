import type { Schemas } from '@/api/api.client'

export type AnnouncementForm = { title: string; body: string; link: string }

export type AnnouncementErrors = Partial<Record<keyof AnnouncementForm, string>>

export type AnnouncementValue = { title: string; body: string; link: string | null }

export type AnnouncementResult = { value: AnnouncementValue } | { errors: AnnouncementErrors }

export const EMPTY_ANNOUNCEMENT_FORM: AnnouncementForm = { title: '', body: '', link: '' }

const MAX_TITLE = 120
const MAX_BODY = 2000
const MAX_LINK = 500

const length = (value: string) => [...value].length

export function isHttpsUrl(value: string): boolean {
  if (!/^https:\/\//i.test(value)) return false
  try {
    return new URL(value).hostname !== ''
  } catch {
    return false
  }
}

const tooLong = (max: number) => `Use ${max} characters or fewer.`

export function validateAnnouncement(form: AnnouncementForm): AnnouncementResult {
  const errors: AnnouncementErrors = {}

  const title = form.title.trim()
  if (!title) errors.title = 'A title is required.'
  else if (length(title) > MAX_TITLE) errors.title = tooLong(MAX_TITLE)

  const body = form.body.trim()
  if (!body) errors.body = 'Some text is required.'
  else if (length(body) > MAX_BODY) errors.body = tooLong(MAX_BODY)

  const link = form.link.trim()
  if (link && !isHttpsUrl(link)) errors.link = 'Use an absolute https:// link.'
  else if (length(link) > MAX_LINK) errors.link = tooLong(MAX_LINK)

  if (Object.keys(errors).length > 0) return { errors }
  return { value: { title, body, link: link || null } }
}

export const toForm = (announcement: Schemas.AnnouncementView): AnnouncementForm => ({
  title: announcement.title,
  body: announcement.body,
  link: announcement.link ?? '',
})

export function changedFields(
  current: Schemas.AnnouncementView,
  next: AnnouncementValue
): Schemas.UpdateAnnouncementRequest {
  return {
    ...(next.title !== current.title ? { title: next.title } : {}),
    ...(next.body !== current.body ? { body: next.body } : {}),
    ...(next.link !== (current.link ?? null) ? { link: next.link } : {}),
  }
}
