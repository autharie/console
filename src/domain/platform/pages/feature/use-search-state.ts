import { useCallback, useMemo } from 'react'
import { useRouterState } from '@tanstack/react-router'

import { useSearchNav, type SearchPatch } from '@/lib/search-nav'

type UpdateOptions = { replace?: boolean; resetPage?: boolean }

export type SearchUpdate<S> = (patch: Partial<S>, options?: UpdateOptions) => void

const toPatch = (patch: Record<string, unknown>): SearchPatch =>
  Object.fromEntries(
    Object.entries(patch).map(([key, value]) => [
      key,
      value === undefined || value === '' ? undefined : String(value),
    ])
  )

export function useSearchState<S extends Record<string, unknown>>(
  parse: (raw: Record<string, unknown>) => S
) {
  const raw = useRouterState({ select: (s): Record<string, unknown> => s.location.search })
  const navigate = useSearchNav()
  const search = useMemo(() => parse(raw), [raw, parse])

  const update = useCallback(
    (patch: Partial<S>, options: UpdateOptions = {}) => {
      navigate(toPatch({ ...(options.resetPage ? { page: undefined } : {}), ...patch }), {
        replace: options.replace ?? false,
      })
    },
    [navigate]
  )

  return { search, update }
}
