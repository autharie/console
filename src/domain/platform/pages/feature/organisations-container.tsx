import { usePlatformTenants } from '@/api/platform.api'
import { paginate } from '@/components/mockup'
import { go, platformPath } from '@/lib/nav'
import { parseOrganisationsSearch } from '../../search'
import { OrganisationsPage, type OrganisationFilter } from '../ui/organisations-page'
import { useSearchState } from './use-search-state'

export function OrganisationsContainer() {
  const { search, update } = useSearchState(parseOrganisationsSearch)
  const tenants = usePlatformTenants().data ?? []
  const filter: OrganisationFilter = search.filter ?? 'all'
  const q = (search.q ?? '').toLowerCase()
  const isPilot = (statusLabel: string) => statusLabel === 'Pilot'
  const matches = tenants.filter(
    (t) =>
      (filter === 'all' ||
        (filter === 'pilot' && isPilot(t.statusLabel)) ||
        (filter === 'sus' && t.status === 'er')) &&
      (!q || `${t.name} ${t.slug}`.toLowerCase().includes(q))
  )
  const pageSize = search.pageSize ?? 10
  const page = paginate(matches, search.page ?? 1, pageSize)

  return (
    <OrganisationsPage
      rows={page.rows}
      total={page.total}
      q={search.q ?? ''}
      onQ={(value) => update({ q: value || undefined }, { replace: true, resetPage: true })}
      filter={filter}
      counts={{
        all: tenants.length,
        pilot: tenants.filter((t) => isPilot(t.statusLabel)).length,
        sus: tenants.filter((t) => t.status === 'er').length,
      }}
      onFilter={(value) =>
        update({ filter: value === 'all' ? undefined : value }, { resetPage: true })
      }
      page={search.page ?? 1}
      pageSize={pageSize}
      onPage={(next) => update({ page: next === 1 ? undefined : next })}
      onOpen={(t) => go(platformPath(`organisations/${t.id}`))}
    />
  )
}
