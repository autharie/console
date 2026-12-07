import { usePlatformAnnouncements } from '@/api/announcement.api'
import { parsePagedSearch } from '../../search'
import { AnnouncementsPage } from '../ui/announcements-page'
import { deleteAnnouncement, publishAnnouncement } from './announcement-actions'
import { gate } from './gate'
import { useSearchState } from './use-search-state'
import { useOpenSheet, useUrlSheet } from './use-url-sheet'

export function AnnouncementsContainer() {
  const { search } = useSearchState(parsePagedSearch)
  const list = usePlatformAnnouncements()
  useUrlSheet(search.sheet)
  const openSheet = useOpenSheet()
  const state = gate(list)
  if (state) return state
  return (
    <AnnouncementsPage
      rows={list.data ?? []}
      hasMore={list.hasMore}
      loadingMore={list.isFetchingMore}
      onLoadMore={() => void list.loadMore()}
      onNew={() => openSheet('announcement')}
      onEdit={(announcement) => openSheet(`announcement:${announcement.id}`)}
      onPublish={publishAnnouncement}
      onDelete={deleteAnnouncement}
    />
  )
}
