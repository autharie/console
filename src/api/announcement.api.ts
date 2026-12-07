import { useInfiniteQuery, useQuery } from '@tanstack/react-query'

import type { Schemas } from '@/api/api.client'
import { flattenPages, hasMorePages } from '@/domain/platform/adapters/cursor'
import { useSession } from '@/store/session'

import { createApi } from './http'
import { platformKeys } from './platform.api'
import { queryClient } from './query-client'

export const announcementKeys = {
  all: ['announcements'] as const,
  list: ['announcements', 'list'] as const,
  unread: ['announcements', 'unread'] as const,
  platform: ['platform', 'announcements'] as const,
}

const LIST_PAGE_LIMIT = 20

const useAnnouncementPages = (
  queryKey: readonly unknown[],
  path: '/announcements' | '/platform/announcements'
) => {
  const query = useInfiniteQuery({
    queryKey,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      createApi(signal).get(path, { query: { limit: LIST_PAGE_LIMIT, cursor: pageParam } }),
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

export const useAnnouncements = () => useAnnouncementPages(announcementKeys.list, '/announcements')

export const usePlatformAnnouncements = () =>
  useAnnouncementPages(announcementKeys.platform, '/platform/announcements')

export function useUnreadAnnouncements() {
  const { signedIn } = useSession()
  return useQuery({
    queryKey: announcementKeys.unread,
    enabled: signedIn,
    staleTime: 0,
    retry: false,
    queryFn: async ({ signal }) =>
      (await createApi(signal).get('/announcements/unread')).data.count,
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

export const announcementActions = {
  markSeen: async () => {
    await createApi().put('/announcements/seen')
    await queryClient.cancelQueries({ queryKey: announcementKeys.unread })
    queryClient.setQueryData<number>(announcementKeys.unread, 0)
  },
  create: async (body: Schemas.CreateAnnouncementRequest) => {
    try {
      await createApi().post('/platform/announcements', { body })
    } finally {
      await refreshStaff()
    }
  },
  update: async (id: string, body: Schemas.UpdateAnnouncementRequest) => {
    try {
      await createApi().patch('/platform/announcements/{announcement_id}', {
        path: { announcement_id: id },
        body,
      })
    } finally {
      await refreshStaff()
    }
  },
  publish: async (id: string) => {
    try {
      await createApi().put('/platform/announcements/{announcement_id}/status', {
        path: { announcement_id: id },
        body: { status: 'published' },
      })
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
