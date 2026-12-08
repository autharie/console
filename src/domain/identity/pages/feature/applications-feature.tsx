import { useIdentityApplications, useSlowWait } from '@/api/identity.api'

import { applicationNewPath, applicationPath, go } from '@/lib/nav'

import { pagedTotal } from '../../adapters/application'
import { ApplicationsPage } from '../ui/applications-page'
import { DEFAULT_PAGE_SIZE, parseApplications } from './search'
import { useRealmIds } from './hooks'
import { QueryGate } from './query-state'
import { useSearchState, useSheetFromUrl } from './url'

const SLOW_AFTER_MS = 20_000

export function ApplicationsFeature() {
  const { orgId, deploymentId, realmId } = useRealmIds()
  const [search, update] = useSearchState(parseApplications)
  useSheetFromUrl(search.sheet)
  const pageSize = search.pageSize ?? DEFAULT_PAGE_SIZE
  const page = search.page ?? 1
  const query = useIdentityApplications(page, pageSize)
  const slow = useSlowWait(query.isLoading, SLOW_AFTER_MS)
  const data = query.data

  return (
    <QueryGate
      title='Applications'
      isLoading={query.isLoading || !data}
      error={query.error}
      retry={() => void query.refetch()}
      hint={
        slow
          ? 'The data plane is slow to answer. Still waiting…'
          : 'Asking the data plane for the applications…'
      }
    >
      {data ? (
        <ApplicationsPage
          rows={data.rows}
          total={pagedTotal(page, pageSize, data.rows.length, data.hasMore)}
          page={page}
          pageSize={pageSize}
          onPage={(next) => update({ page: next === 1 ? undefined : next })}
          onPageSize={(size) =>
            update({ pageSize: size === DEFAULT_PAGE_SIZE ? undefined : size, page: undefined })
          }
          onOpen={(a) => go(applicationPath(orgId, deploymentId, realmId, a.id))}
          onNew={() => go(applicationNewPath(orgId, deploymentId, realmId))}
        />
      ) : null}
    </QueryGate>
  )
}
