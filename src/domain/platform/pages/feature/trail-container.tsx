import { useTrail } from '@/api/platform.api'
import { parsePagedSearch } from '../../search'
import { TrailPage } from '../ui/trail-page'
import { gate } from './gate'
import { useSearchState } from './use-search-state'

export function TrailContainer() {
  const { search, update } = useSearchState(parsePagedSearch)
  const pageSize = search.pageSize ?? 10
  const current = search.page ?? 1
  const trail = useTrail(current, pageSize)
  const rows = (trail.data ?? []).slice((current - 1) * pageSize, current * pageSize)
  const state = gate(trail)
  if (state) return state
  return (
    <TrailPage
      rows={rows}
      total={trail.total}
      page={current}
      pageSize={pageSize}
      onPage={(next) => update({ page: next === 1 ? undefined : next })}
    />
  )
}
