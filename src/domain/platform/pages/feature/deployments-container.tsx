import { usePlatformDataPlanes, usePlatformDeployments } from '@/api/platform.api'
import { paginate } from '@/components/mockup'
import { go, platformPath } from '@/lib/nav'
import { parseDeploymentsSearch } from '../../search'
import { DeploymentsPage, type DeploymentFilter } from '../ui/deployments-page'
import { gate } from './gate'
import { useSearchState } from './use-search-state'
import { useOpenSheet, useUrlSheet } from './use-url-sheet'

export function DeploymentsContainer() {
  const { search, update } = useSearchState(parseDeploymentsSearch)
  const deploymentsQuery = usePlatformDeployments()
  const planes = usePlatformDataPlanes().data ?? []
  useUrlSheet(search.sheet)
  const openSheet = useOpenSheet()
  const live = deploymentsQuery.data ?? []

  const q = (search.q ?? '').toLowerCase()
  const dataPlane = search.dp ?? 'all'
  const filter: DeploymentFilter = search.status ?? 'all'
  const matches = live.filter(
    (d) =>
      (filter === 'all' || d.status === filter) &&
      (dataPlane === 'all' || d.dataPlane === dataPlane) &&
      (!q || `${d.name} ${d.organisation}`.toLowerCase().includes(q))
  )
  const pageSize = search.pageSize ?? 10
  const page = paginate(matches, search.page ?? 1, pageSize)

  const state = gate(deploymentsQuery)
  if (state) return state

  return (
    <DeploymentsPage
      rows={page.rows}
      total={page.total}
      q={search.q ?? ''}
      onQ={(value) => update({ q: value || undefined }, { replace: true, resetPage: true })}
      dataPlane={dataPlane}
      dataPlaneNames={planes.map((d) => d.name)}
      onDataPlane={(name) => update({ dp: name === 'all' ? undefined : name }, { resetPage: true })}
      filter={filter}
      counts={{
        er: live.filter((d) => d.status === 'er').length,
        in: live.filter((d) => d.status === 'in').length,
      }}
      onFilter={(value) =>
        update({ status: value === 'all' ? undefined : value }, { resetPage: true })
      }
      page={search.page ?? 1}
      pageSize={pageSize}
      onPage={(next) => update({ page: next === 1 ? undefined : next })}
      onUptime={(d) => openSheet(`uptime:${d.id}`)}
      onOpen={(d) => go(platformPath(`organisations/${d.organisationId}`))}
    />
  )
}
