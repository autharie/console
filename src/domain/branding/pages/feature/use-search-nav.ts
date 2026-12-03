import { useRouter } from '@tanstack/react-router'

import { go, isSpaceRoute, realmPath, useRoute, withSearch } from '@/lib/nav'

type SearchPatch = Record<string, string | undefined>

export function useSearchNav() {
  const route = useRoute()
  const router = useRouter()
  const ids = isSpaceRoute(route) ? route : null

  return (patch: SearchPatch, replace = false) => {
    if (!ids) return
    const live: Record<string, unknown> = router.state.location.search
    const merged: Record<string, string> = {}
    for (const [key, value] of Object.entries({ ...live, ...patch })) {
      if (typeof value === 'string' && value) merged[key] = value
    }
    const tail = [ids.p, ids.sub].filter(Boolean).join('/')
    go(withSearch(realmPath(ids.orgId, ids.deploymentId, ids.realmId, tail), merged), { replace })
  }
}
