import { useState } from 'react'
import { PageFleetTrail } from '@/domain/platform/pages/ui/page-fleet-trail'
import { usePlatform } from './platform-store'

const PAGE = 10

export function PlatformTrailPage() {
  const { trail } = usePlatform()
  const [shown, setShown] = useState(PAGE)

  return (
    <PageFleetTrail
      entries={trail.slice(0, shown)}
      isLoading={false}
      hasMore={trail.length > shown}
      isLoadingMore={false}
      onLoadMore={() => setShown((count) => count + PAGE)}
    />
  )
}
