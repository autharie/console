import { useInfiniteQuery, useQuery } from '@tanstack/react-query'

import type { Schemas } from '@/api/api.client'
import { runSave, type SaveGateway, type SavePlan } from '@/domain/announcements/save'
import { flattenPages, hasMorePages, type CursorPage } from '@/domain/platform/adapters/cursor'
import { useSession } from '@/store/session'

import { createApi, request } from './http'
import { platformKeys } from './platform.api'
import { queryClient } from './query-client'

export const announcementKeys = {
  all: ['announcements'] as const,
  list: ['announcements', 'list'] as const,
  unread: ['announcements', 'unread'] as const,
  platform: ['platform', 'announcements'] as const,
}

const LIST_PAGE_LIMIT = 20
const SCAN_PAGE_LIMIT = 50

const useCursorPages = <T>(
  queryKey: readonly unknown[],
  fetchPage: (cursor: string | undefined, signal: AbortSignal) => Promise<CursorPage<T>>
) => {
  const query = useInfiniteQuery({
    queryKey,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => fetchPage(pageParam, signal),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  })
  const pages = query.data?.pages
  return {
    data: pages ? flattenPages(pages) : undefined,
    hasMore: pages ? hasMorePages(pages) : false,
    isLoading: query.isLoading,
    isFetchingMore: query.isFetchingNextPage,
    error: query.error,
    refetch: () => query.refetch(),
    loadMore: () => query.fetchNextPage(),
  }
}

export const useAnnouncements = () =>
  useCursorPages(announcementKeys.list, (cursor, signal) =>
    createApi(signal).get('/announcements', { query: { limit: LIST_PAGE_LIMIT, cursor } })
  )

export const usePlatformAnnouncements = () =>
  useCursorPages(announcementKeys.platform, (cursor, signal) =>
    createApi(signal).get('/platform/announcements', {
      query: { limit: LIST_PAGE_LIMIT, cursor },
    })
  )

async function findPlatformAnnouncement(id: string, signal: AbortSignal) {
  let cursor: string | undefined
  do {
    const page = await createApi(signal).get('/platform/announcements', {
      query: { limit: SCAN_PAGE_LIMIT, cursor },
    })
    const found = page.data.find((announcement) => announcement.id === id)
    if (found) return found
    cursor = page.next_cursor ?? undefined
  } while (cursor)
  return null
}

/**
 * One announcement as staff sees it, read from the list: the API has no route for a single
 * one. Nothing is kept once the editor closes, so it always opens on what is stored.
 */
export const usePlatformAnnouncement = (id: string) =>
  useQuery({
    queryKey: [...announcementKeys.platform, 'one', id] as const,
    enabled: Boolean(id),
    gcTime: 0,
    queryFn: ({ signal }) => findPlatformAnnouncement(id, signal),
  })

export function useUnreadAnnouncements() {
  const { signedIn } = useSession()
  return useQuery({
    queryKey: announcementKeys.unread,
    enabled: signedIn,
    staleTime: 0,
    retry: false,
    queryFn: async ({ signal }) => (await createApi(signal).get('/announcements/unread')).data,
  })
}

const refresh = async (...keys: ReadonlyArray<readonly unknown[]>) => {
  await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
}

const refreshStaff = () =>
  refresh(
    announcementKeys.platform,
    announcementKeys.list,
    announcementKeys.unread,
    platformKeys.trail,
    platformKeys.staffActions
  )

const one = (id: string) => ({ path: { announcement_id: id } })

const writes: SaveGateway = {
  create: async (body) => (await createApi().post('/platform/announcements', { body })).data,
  update: async (id, body) =>
    (await createApi().patch('/platform/announcements/{announcement_id}', { ...one(id), body }))
      .data,
  setImage: async (id, file) =>
    (
      await request<Schemas.PlatformAnnouncementResponse>(
        'put',
        '/platform/announcements/{announcement_id}/image',
        { ...one(id), body: file }
      )
    ).data,
  removeImage: async (id) =>
    (await createApi().delete('/platform/announcements/{announcement_id}/image', one(id))).data,
  publish: async (id, at) =>
    (
      await createApi().put('/platform/announcements/{announcement_id}/publication', {
        ...one(id),
        body: at ? { at } : {},
      })
    ).data,
  unpublish: async (id) =>
    (await createApi().delete('/platform/announcements/{announcement_id}/publication', one(id)))
      .data,
}

export const announcementActions = {
  markSeen: async () => {
    await createApi().put('/announcements/seen')
    await queryClient.cancelQueries({ queryKey: announcementKeys.unread })
    queryClient.setQueryData<Schemas.UnreadAnnouncementsView>(announcementKeys.unread, {
      count: 0,
      important: null,
    })
  },
  markOneSeen: async (id: string) => {
    await createApi().put('/announcements/{announcement_id}/seen', {
      path: { announcement_id: id },
    })
    await refresh(announcementKeys.unread)
  },
  recordClick: async (id: string) => {
    await createApi().put('/announcements/{announcement_id}/click', {
      path: { announcement_id: id },
    })
    await refresh(announcementKeys.unread)
  },
  save: async (plan: SavePlan) => {
    const outcome = await runSave(plan, writes)
    await refreshStaff()
    return outcome
  },
  publish: async (id: string) => {
    try {
      await writes.publish(id, null)
    } finally {
      await refreshStaff()
    }
  },
  unpublish: async (id: string) => {
    try {
      await writes.unpublish(id)
    } finally {
      await refreshStaff()
    }
  },
  remove: async (id: string) => {
    try {
      await createApi().delete('/platform/announcements/{announcement_id}', {
        path: { announcement_id: id },
      })
    } finally {
      await refreshStaff()
    }
  },
}
