import type { Schemas } from '@/api/api.client'
import { announcementActions } from '@/api/announcement.api'
import { confirmDialog, toast } from '@/components/mockup/layer'
import { deleteNotice, publishNotice, unpublishNotice } from '../../adapters/announcement'
import { attempt } from '../../notify'

type Announcement = Schemas.PlatformAnnouncementView

export const publishAnnouncement = (announcement: Announcement) =>
  confirmDialog({
    title: `Publish "${announcement.title}" now?`,
    body: publishNotice(announcement),
    confirmLabel: 'Publish',
    onConfirm: () =>
      void attempt(async () => {
        await announcementActions.publish(announcement.id)
        toast('Announcement published')
      }),
  })

export const unpublishAnnouncement = (announcement: Announcement) =>
  confirmDialog({
    title: `Unpublish "${announcement.title}"?`,
    body: unpublishNotice(announcement),
    confirmLabel: 'Unpublish',
    danger: true,
    onConfirm: () =>
      void attempt(async () => {
        await announcementActions.unpublish(announcement.id)
        toast('Announcement back to draft')
      }),
  })

export const deleteAnnouncement = (announcement: Announcement) =>
  confirmDialog({
    title: `Delete "${announcement.title}"?`,
    body: deleteNotice(announcement),
    confirmLabel: 'Delete announcement',
    danger: true,
    onConfirm: () =>
      void attempt(async () => {
        await announcementActions.remove(announcement.id)
        toast('Announcement deleted')
      }),
  })
