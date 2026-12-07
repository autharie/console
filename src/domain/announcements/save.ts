import type { Schemas } from '@/api/api.client'

import { isPublished, type AnnouncementContent, type ValidAnnouncement } from './form'

type Announcement = Schemas.PlatformAnnouncementView

export type ImageChange = { kind: 'keep' } | { kind: 'set'; file: Blob } | { kind: 'remove' }

export type SaveStep = 'content' | 'image' | 'publication'

export type SavePlan = {
  content:
    | { kind: 'create'; body: Schemas.CreateAnnouncementRequest }
    | { kind: 'patch'; id: string; body: Schemas.UpdateAnnouncementRequest }
    | { kind: 'keep'; id: string }
  image: ImageChange
  publication: { kind: 'keep' } | { kind: 'publish'; at: string | null } | { kind: 'unpublish' }
}

export type SaveGateway = {
  create: (body: Schemas.CreateAnnouncementRequest) => Promise<Announcement>
  update: (id: string, body: Schemas.UpdateAnnouncementRequest) => Promise<Announcement>
  setImage: (id: string, file: Blob) => Promise<Announcement>
  removeImage: (id: string) => Promise<Announcement>
  publish: (id: string, at: string | null) => Promise<Announcement>
  unpublish: (id: string) => Promise<Announcement>
}

/** `saved` is the announcement as the last step that worked left it. */
export type SaveOutcome = {
  saved: Announcement | null
  failed: { step: SaveStep; error: unknown } | null
}

const pointsKey = (points: ReadonlyArray<Schemas.AnnouncementPoint>) =>
  JSON.stringify(points.map((point) => [point.icon, point.title, point.text]))

const actionKey = (action: Schemas.AnnouncementAction | null | undefined) =>
  action
    ? JSON.stringify([
        action.label,
        action.target.kind,
        action.target.kind === 'url' ? action.target.url : action.target.page,
      ])
    : ''

const audienceKey = (audience: Schemas.AnnouncementAudience) =>
  audience.kind === 'everyone' ? '' : JSON.stringify([...audience.organisation_ids].sort())

function changesOf(
  content: AnnouncementContent,
  original: Announcement
): Schemas.UpdateAnnouncementRequest {
  const body: Schemas.UpdateAnnouncementRequest = {}
  if (content.title !== original.title) body.title = content.title
  if (content.category !== original.category) body.category = content.category
  if (content.important !== original.important) body.important = content.important
  if (pointsKey(content.points) !== pointsKey(original.points)) body.points = content.points
  if (actionKey(content.action) !== actionKey(original.action)) body.action = content.action
  if (
    content.audience.kind !== original.audience.kind ||
    audienceKey(content.audience) !== audienceKey(original.audience)
  ) {
    body.audience = content.audience
  }
  if (content.expires_at !== (original.expires_at ?? null)) body.expires_at = content.expires_at
  return body
}

function publicationOf(
  { publication }: ValidAnnouncement,
  original: Announcement | null
): SavePlan['publication'] {
  if (publication.mode === 'draft') {
    return !original || original.state === 'draft' ? { kind: 'keep' } : { kind: 'unpublish' }
  }
  if (publication.mode === 'now') {
    return isPublished(original) ? { kind: 'keep' } : { kind: 'publish', at: null }
  }
  return original?.state === 'scheduled' && original.published_at === publication.at
    ? { kind: 'keep' }
    : { kind: 'publish', at: publication.at }
}

export function planSave(
  valid: ValidAnnouncement,
  original: Announcement | null,
  image: ImageChange
): SavePlan {
  const publication = publicationOf(valid, original)
  if (!original) {
    const { action, expires_at, ...rest } = valid.content
    const body = { ...rest, ...(action ? { action } : {}), ...(expires_at ? { expires_at } : {}) }
    return {
      content: { kind: 'create', body },
      image: image.kind === 'set' ? image : { kind: 'keep' },
      publication,
    }
  }
  const body = changesOf(valid.content, original)
  return {
    content:
      Object.keys(body).length > 0
        ? { kind: 'patch', id: original.id, body }
        : { kind: 'keep', id: original.id },
    image: image.kind === 'remove' && !original.image_path ? { kind: 'keep' } : image,
    publication,
  }
}

export const changesNothing = (plan: SavePlan) =>
  plan.content.kind === 'keep' && plan.image.kind === 'keep' && plan.publication.kind === 'keep'

export async function runSave(plan: SavePlan, gateway: SaveGateway): Promise<SaveOutcome> {
  let saved: Announcement | null = null
  let step: SaveStep = 'content'
  try {
    let id: string
    if (plan.content.kind === 'create') {
      saved = await gateway.create(plan.content.body)
      id = saved.id
    } else {
      id = plan.content.id
      if (plan.content.kind === 'patch') saved = await gateway.update(id, plan.content.body)
    }

    step = 'image'
    if (plan.image.kind === 'set') saved = await gateway.setImage(id, plan.image.file)
    if (plan.image.kind === 'remove') saved = await gateway.removeImage(id)

    step = 'publication'
    if (plan.publication.kind === 'publish') saved = await gateway.publish(id, plan.publication.at)
    if (plan.publication.kind === 'unpublish') saved = await gateway.unpublish(id)

    return { saved, failed: null }
  } catch (error) {
    return { saved, failed: { step, error } }
  }
}

export function savedNotice(plan: SavePlan): string {
  if (plan.publication.kind === 'unpublish') return 'Announcement back to draft'
  if (plan.publication.kind === 'publish') {
    return plan.publication.at ? 'Announcement scheduled' : 'Announcement published'
  }
  return plan.content.kind === 'create' ? 'Draft created' : 'Announcement saved'
}

export function failureNotice(plan: SavePlan, step: SaveStep, message: string): string {
  if (step === 'content') return `Not saved: ${message}`
  const kept = plan.content.kind === 'create' ? 'Saved as a draft' : 'Saved'
  const failed = step === 'image' ? 'the image was not sent' : 'the publication did not change'
  return `${kept}, but ${failed}: ${message}`
}
