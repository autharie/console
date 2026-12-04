import { usePlatformReleases } from '@/api/platform.api'
import { paginate } from '@/components/mockup'
import { parsePagedSearch } from '../../search'
import { ReleasesPage } from '../ui/releases-page'
import { moveRelease, offerRelease } from './release-actions'
import { useOpenSheet, useUrlSheet } from './use-url-sheet'
import { gate } from './gate'
import { useSearchState } from './use-search-state'

export function ReleasesContainer() {
  const { search, update } = useSearchState(parsePagedSearch)
  const kind = 'ferriskey'
  const query = usePlatformReleases(kind)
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
      onOpen={(release) => openSheet(`rel:${kind}:${release.version}`)}
      onPublish={() => openSheet(`release:${kind}`)}
      onMove={(release, status) => moveRelease(kind, release, status)}
      onOffer={(release) => offerRelease(kind, release)}
    />
  )
}
