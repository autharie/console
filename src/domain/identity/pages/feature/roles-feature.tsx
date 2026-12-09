import { useIdentityRoles, useSlowWait } from '@/api/identity.api'

import { pagedTotal } from '../../adapters/application'
import { RolesPage } from '../ui/roles-page'
import { DEFAULT_PAGE_SIZE, parsePage } from './search'
import { QueryGate } from './query-state'
import { useSearchState, useSheetFromUrl } from './url'

const SLOW_AFTER_MS = 20_000

export function RolesFeature() {
  const [search, update] = useSearchState(parsePage)
  useSheetFromUrl(search.sheet)
  const pageSize = search.pageSize ?? DEFAULT_PAGE_SIZE
  const page = search.page ?? 1
  const query = useIdentityRoles(page, pageSize)
  const slow = useSlowWait(query.isLoading, SLOW_AFTER_MS)
  const data = query.data

  return (
    <QueryGate
      title='Roles'
      isLoading={query.isLoading || !data}
      error={query.error}
      retry={() => void query.refetch()}
      hint={
        slow
          ? 'The data plane is slow to answer. Still waiting…'
          : 'Asking the data plane for the roles…'
      }
    >
      {data ? (
        <RolesPage
          rows={data.rows}
          total={pagedTotal(page, pageSize, data.rows.length, data.hasMore)}
          page={page}
          pageSize={pageSize}
          onPage={(next) => update({ page: next === 1 ? undefined : next })}
          onPageSize={(size) =>
            update({ pageSize: size === DEFAULT_PAGE_SIZE ? undefined : size, page: undefined })
          }
          onOpen={(r) => update({ sheet: `role:${r.id}` })}
          onNew={() => update({ sheet: 'newrole' })}
        />
      ) : null}
    </QueryGate>
  )
}
