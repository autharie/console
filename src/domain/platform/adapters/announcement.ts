import type { Schemas } from '@/api/api.client'
import type { TagTone } from '@/components/mockup'
import { isPublished, type PublicationMode } from '@/domain/announcements/form'
import { formatShortDate } from '@/domain/shared/adapters/date'

type Announcement = Schemas.PlatformAnnouncementView

export const ANNOUNCEMENT_STATE: Record<
  Schemas.AnnouncementState,
  { label: string; tone: TagTone | undefined }
> = {
  draft: { label: 'Draft', tone: undefined },
  scheduled: { label: 'Scheduled', tone: 'br' },
  live: { label: 'Live', tone: 'ok' },
  expired: { label: 'Expired', tone: 'wa' },
}

export function audienceLabel(audience: Schemas.AnnouncementAudience): string {
  if (audience.kind === 'everyone') return 'Everyone'
  const count = audience.organisation_ids.length
  if (count === 0) return 'Nobody'
  return count === 1 ? '1 organisation' : `${count} organisations`
}

const readers = (audience: Schemas.AnnouncementAudience): string => {
  if (audience.kind === 'everyone') return 'Every user'
  const count = audience.organisation_ids.length
  if (count === 0) return 'Nobody, because its organisations are gone,'
  return count === 1 ? 'The members of 1 organisation' : `The members of ${count} organisations`
}

export function publishNotice(announcement: Pick<Announcement, 'audience' | 'important'>): string {
  const dialog = announcement.important
    ? ' It also opens in a dialog the next time they load the console.'
    : ''
  return `${readers(announcement.audience)} will see it in What's new.${dialog} You can take it back to draft.`
}

export function unpublishNotice(announcement: Pick<Announcement, 'state'>): string {
  return announcement.state === 'scheduled'
    ? 'It goes back to draft and will not be published on its date.'
    : 'It goes back to draft and disappears for every user. Those who read it will not see it as new again.'
}

export function deleteNotice(announcement: Announcement): string {
  return announcement.state === 'live'
    ? 'It disappears for every user, with its read and click counts. This cannot be undone.'
    : 'The announcement is removed, with its read and click counts. This cannot be undone.'
}

export const canPublish = (announcement: Announcement) =>
  announcement.state === 'draft' || announcement.state === 'scheduled'

export const canUnpublish = (announcement: Announcement) => announcement.state !== 'draft'

type Stored = Pick<Announcement, 'state' | 'expires_at'> | null

/** What the editor offers: an announcement users already received is not scheduled again. */
export function publicationOptions(
  stored: Stored
): ReadonlyArray<{ value: PublicationMode; label: string }> {
  if (isPublished(stored)) {
    return [
      { value: 'now', label: 'Published' },
      { value: 'draft', label: 'Back to draft' },
    ]
  }
  return [
    { value: 'draft', label: 'Draft' },
    { value: 'now', label: 'Publish now' },
    { value: 'schedule', label: 'Schedule' },
  ]
}

export function publicationHint(mode: PublicationMode, stored: Stored): string {
  if (mode === 'schedule') return 'It appears for its audience at this date, in your local time.'
  if (mode === 'draft') {
    if (!stored || stored.state === 'draft') return 'It stays here until you publish it.'
    return unpublishNotice(stored)
  }
  if (stored?.state === 'expired' && stored.expires_at) {
    return `It left What's new on ${formatShortDate(stored.expires_at)}. Move or clear the end date to show it again.`
  }
  return isPublished(stored)
    ? 'It stays published. Users see your changes when you save.'
    : "Its audience sees it in What's new when you save."
}

export function saveLabel(mode: PublicationMode, stored: Stored): string {
  if (mode === 'schedule') return 'Save and schedule'
  if (mode === 'now') return isPublished(stored) ? 'Save' : 'Save and publish'
  return !stored || stored.state === 'draft' ? 'Save draft' : 'Save as draft'
}
