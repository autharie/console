import { useState } from 'react'
import { useGetTrail } from '@/api/platform.api'
import { PageFleetTrail } from '../ui/page-fleet-trail'

const PAGE = 10

export default function PageFleetTrailFeature() {
  const trail = useGetTrail()
  const [shown, setShown] = useState(PAGE)
  const entries = trail.data ?? []

  return (
    <PageFleetTrail
      entries={entries.slice(0, shown)}
      isLoading={trail.isLoading}
      hasMore={entries.length > shown}
      isLoadingMore={false}
      onLoadMore={() => setShown((count) => count + PAGE)}
    />
  )
}
