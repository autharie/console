import {
  announcementActions,
  useAnnouncements,
  useUnreadAnnouncements,
} from '@/api/announcement.api'
import { openSheet } from '@/components/mockup/layer'
import { WhatsNewButton } from '../ui/whats-new-button'
import { WhatsNewSheet } from '../ui/whats-new-sheet'

export function WhatsNewSheetContainer() {
  const list = useAnnouncements()
  return (
    <WhatsNewSheet
      rows={list.data}
      isLoading={list.isLoading}
      error={list.error}
      hasMore={list.hasMore}
      loadingMore={list.isFetchingMore}
      onLoadMore={() => void list.loadMore()}
      onRetry={() => void list.refetch()}
    />
  )
}

export function WhatsNewContainer() {
  const unread = useUnreadAnnouncements().data ?? 0
  const open = () => {
    openSheet(<WhatsNewSheetContainer />)
    void announcementActions.markSeen().catch(() => undefined)
  }
  return <WhatsNewButton unread={unread} onOpen={open} />
}
