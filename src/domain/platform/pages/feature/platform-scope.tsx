import type { ReactNode } from 'react'

import { usePlatformRights } from '@/api/platform.api'
import { ErrorState, ForbiddenState, LoadingState } from './query-states'

export function PlatformScope({ children }: { children: ReactNode }) {
  const rights = usePlatformRights()
  if (rights.isLoading) return <LoadingState />
  if (rights.error) return <ErrorState error={rights.error} onRetry={() => void rights.refetch()} />
  if (!rights.data?.includes('view_estate')) return <ForbiddenState />
  return <>{children}</>
}
