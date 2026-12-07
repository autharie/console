import type { Schemas } from '@/api/api.client'

import { isHttpsUrl } from './card'

export type AnnouncementForm = {
  title: string
  pointTitle: string
  pointText: string
  link: string
}

export type AnnouncementErrors = Partial<Record<keyof AnnouncementForm, string>>

export type AnnouncementResult =
  { value: Schemas.CreateAnnouncementRequest } | { errors: AnnouncementErrors }

export const EMPTY_ANNOUNCEMENT_FORM: AnnouncementForm = {
  title: '',
  pointTitle: '',
  pointText: '',
  link: '',
}

const MAX_TITLE = 120
const MAX_POINT_TITLE = 60
const MAX_POINT_TEXT = 240
const MAX_LINK = 500

const length = (value: string) => [...value].length

const tooLong = (max: number) => `Use ${max} characters or fewer.`

const required = (value: string, max: number, missing: string) => {
  if (!value) return missing
  return length(value) > max ? tooLong(max) : undefined
}

export function validateAnnouncement(form: AnnouncementForm): AnnouncementResult {
  const title = form.title.trim()
  const pointTitle = form.pointTitle.trim()
  const pointText = form.pointText.trim()
  const link = form.link.trim()

  const errors: AnnouncementErrors = {}
  const report = (field: keyof AnnouncementForm, message: string | undefined) => {
    if (message) errors[field] = message
  }
  report('title', required(title, MAX_TITLE, 'A title is required.'))
  report('pointTitle', required(pointTitle, MAX_POINT_TITLE, 'A point is required.'))
  report('pointText', required(pointText, MAX_POINT_TEXT, 'Some text is required.'))
  if (link && !isHttpsUrl(link)) report('link', 'Use an absolute https:// link.')
  else if (length(link) > MAX_LINK) report('link', tooLong(MAX_LINK))
  if (Object.keys(errors).length > 0) return { errors }

  return {
    value: {
      title,
      category: 'new',
      points: [{ icon: 'sparkles', title: pointTitle, text: pointText }],
      audience: { kind: 'everyone' },
      ...(link ? { action: { label: 'Learn more', target: { kind: 'url', url: link } } } : {}),
    },
  }
}
