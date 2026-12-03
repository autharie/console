import { useCallback } from 'react'
import { useRouter } from '@tanstack/react-router'

import { go, isSpaceRoute, spacePath, useRoute, withSearch } from '@/lib/nav'

export type SearchPatch = Record<string, string | undefined>

export function useSearchNav() {
  const route = useRoute()
  const router = useRouter()

  return useCallback(
    (patch: SearchPatch, options: { replace?: boolean } = {}) => {
      if (!isSpaceRoute(route)) return
      const live: Record<string, unknown> = router.state.location.search
      const merged: Record<string, string> = {}
      for (const [key, value] of Object.entries({ ...live, ...patch })) {
        if (typeof value === 'string' && value) merged[key] = value
      }
      const tail = [route.p, ...route.rest].filter(Boolean).join('/') || 'overview'
      go(withSearch(spacePath(route.lv, route, tail), merged), options)
    },
    [route, router]
  )
}
