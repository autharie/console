import { useTrail } from '@/api/platform.api'
import { paginate } from '@/components/mockup'
import { parsePagedSearch } from '../../search'
import { TrailPage } from '../ui/trail-page'
import { useSearchState } from './use-search-state'

export function TrailContainer() {
  const { search, update } = useSearchState(parsePagedSearch)
  const trail = useTrail().data ?? []
  const pageSize = search.pageSize ?? 10
  const page = paginate(trail, search.page ?? 1, pageSize)
  return (
    <TrailPage
      rows={page.rows}
      total={page.total}
      page={search.page ?? 1}
      pageSize={pageSize}
      onPage={(next) => update({ page: next === 1 ? undefined : next })}
    />
  )
}
