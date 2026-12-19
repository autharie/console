import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { activityQuery, parseActivity } from '@/domain/platform/adapters/activity'
import type { Window } from '@/domain/platform/range'

import { createApi } from './http'

export const activityKeys = {
  window: (from: string, to: string, bucket: number) =>
    ['platform', 'activity', from, to, bucket] as const,
}

export const useActivity = (window: Window) => {
  const query = activityQuery(window)
  return useQuery({
    queryKey: activityKeys.window(query.from, query.to, query.bucket),
    queryFn: async ({ signal }) =>
      parseActivity(await createApi(signal).get('/platform/activity', { query })),
    placeholderData: keepPreviousData,
  })
}
