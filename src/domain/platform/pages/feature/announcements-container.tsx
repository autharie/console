import { usePlatformAnnouncements } from '@/api/announcement.api'
import { go, platformPath } from '@/lib/nav'
import { AnnouncementsPage } from '../ui/announcements-page'
import {
  deleteAnnouncement,
  publishAnnouncement,
  unpublishAnnouncement,
} from './announcement-actions'
import { gate } from './gate'

export function AnnouncementsContainer() {
  const list = usePlatformAnnouncements()
  const state = gate(list)
  if (state) return state
  return (
    <AnnouncementsPage
      rows={list.data ?? []}
      hasMore={list.hasMore}
      loadingMore={list.isFetchingMore}
      onLoadMore={() => void list.loadMore()}
      onNew={() => go(platformPath('announcements/new'))}
      onEdit={(announcement) => go(platformPath(`announcements/${announcement.id}`))}
      onPublish={publishAnnouncement}
      onUnpublish={unpublishAnnouncement}
      onDelete={deleteAnnouncement}
    />
  )
}
