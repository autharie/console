import { useEffect, useMemo, type MouseEvent } from 'react'

import type { Schemas } from '@/api/api.client'
import {
  announcementActions,
  useAnnouncements,
  useUnreadAnnouncements,
} from '@/api/announcement.api'
import { useOrganisations } from '@/api/shared.api'
import { closeDialog, closeLayer, openDialog, openSheet } from '@/components/mockup/layer'
import { appConfig } from '@/lib/config'
import { go, isSpaceRoute, useRoute } from '@/lib/nav'

import { toCardContent, type CardAction } from '../../card'
import type { PageIds } from '../../console-page'
import { createImportantGate } from '../../important'
import { ImportantDialog } from '../ui/important-dialog'
import { WhatsNewButton } from '../ui/whats-new-button'
import { WhatsNewSheet } from '../ui/whats-new-sheet'

const importantGate = createImportantGate()

function useHere(): { here: PageIds; settled: boolean } {
  const route = useRoute()
  const organisations = useOrganisations()
  const space = isSpaceRoute(route) && route.orgId ? route : null
  const orgId = space?.orgId ?? organisations.data?.[0]?.id ?? ''
  const deploymentId = space?.deploymentId ?? ''
  const realmId = space?.realmId ?? ''
  const here = useMemo(() => ({ orgId, deploymentId, realmId }), [orgId, deploymentId, realmId])
  return { here, settled: space !== null || !organisations.isLoading }
}

const opensHere = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey

function follow(id: string, action: CardAction, event: MouseEvent<HTMLAnchorElement>) {
  void announcementActions.recordClick(id).catch(() => undefined)
  if (!action.target || !opensHere(event)) return
  event.preventDefault()
  closeLayer()
  closeDialog()
  go(action.target)
}

export function WhatsNewSheetContainer() {
  const list = useAnnouncements()
  const { here } = useHere()
  const apiUrl = appConfig().apiUrl
  return (
    <WhatsNewSheet
      rows={list.data?.map((announcement) => ({
        id: announcement.id,
        content: toCardContent(announcement, here, apiUrl),
      }))}
      isLoading={list.isLoading}
      error={list.error}
      hasMore={list.hasMore}
      loadingMore={list.isFetchingMore}
      onLoadMore={() => void list.loadMore()}
      onRetry={() => void list.refetch()}
      onAction={follow}
    />
  )
}

function showImportant(announcement: Schemas.AnnouncementView, here: PageIds) {
  openDialog(
    <ImportantDialog
      content={toCardContent(announcement, here, appConfig().apiUrl)}
      onAction={(action, event) => follow(announcement.id, action, event)}
      onClose={closeDialog}
    />,
    () => void announcementActions.markOneSeen(announcement.id).catch(() => undefined)
  )
}

export function WhatsNewContainer() {
  const unread = useUnreadAnnouncements().data
  const { here, settled } = useHere()

  useEffect(() => {
    if (!unread || !settled) return
    const important = importantGate.first(unread.important)
    if (important) showImportant(important, here)
  }, [unread, settled, here])

  const open = () => {
    openSheet(<WhatsNewSheetContainer />)
    void announcementActions.markSeen().catch(() => undefined)
  }
  return <WhatsNewButton unread={unread?.count ?? 0} onOpen={open} />
}
