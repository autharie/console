import type { Schemas } from '@/api/api.client'
import { announcementActions } from '@/api/announcement.api'
import { confirmDialog, toast } from '@/components/mockup/layer'
import { attempt } from '../../notify'

export const publishAnnouncement = (announcement: Schemas.AnnouncementView) =>
  confirmDialog({
    title: `Publish "${announcement.title}"?`,
    body: "Every user will see it in What's new. It cannot be taken back, only deleted.",
    confirmLabel: 'Publish',
    onConfirm: () =>
      void attempt(async () => {
        await announcementActions.publish(announcement.id)
        toast('Announcement published')
      }),
  })

export const deleteAnnouncement = (announcement: Schemas.AnnouncementView) =>
  confirmDialog({
    title: `Delete "${announcement.title}"?`,
    body:
      announcement.status === 'published'
        ? 'It disappears for every user. This cannot be undone.'
        : 'The draft is removed. This cannot be undone.',
    confirmLabel: 'Delete announcement',
    danger: true,
    onConfirm: () =>
      void attempt(async () => {
        await announcementActions.remove(announcement.id)
        toast('Announcement deleted')
      }),
  })
