import { usePlatformReleases } from '@/api/platform.api'
import { paginate } from '@/components/mockup'
import { parsePagedSearch } from '../../search'
import { ReleasesPage } from '../ui/releases-page'
import { useOpenSheet, useUrlSheet } from './use-url-sheet'
import { gate } from './gate'
import { useSearchState } from './use-search-state'

export function ReleasesContainer() {
  const { search, update } = useSearchState(parsePagedSearch)
  const query = usePlatformReleases()
  const releases = query.data ?? []
  useUrlSheet(search.sheet)
  const openSheet = useOpenSheet()
  const pageSize = search.pageSize ?? 10
  const page = paginate(releases, search.page ?? 1, pageSize)
  const state = gate(query)
  if (state) return state
  return (
    <ReleasesPage
      rows={page.rows}
      total={page.total}
      page={search.page ?? 1}
      pageSize={pageSize}
      onPage={(next) => update({ page: next === 1 ? undefined : next })}
      onOpen={(release) => openSheet(`rel:${release.version}`)}
      onPublish={() => openSheet('release')}
    />
  )
}
