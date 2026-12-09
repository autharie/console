import { useIdentityOrganisations, useSlowWait } from '@/api/identity.api'

import { pagedTotal } from '../../adapters/application'
import { OrganisationsPage } from '../ui/organisations-page'
import { DEFAULT_PAGE_SIZE, parsePage } from './search'
import { QueryGate } from './query-state'
import { useSearchState, useSheetFromUrl } from './url'

const SLOW_AFTER_MS = 20_000

export function OrganisationsFeature() {
  const [search, update] = useSearchState(parsePage)
  useSheetFromUrl(search.sheet)
  const pageSize = search.pageSize ?? DEFAULT_PAGE_SIZE
  const page = search.page ?? 1
  const query = useIdentityOrganisations(page, pageSize)
  const slow = useSlowWait(query.isLoading, SLOW_AFTER_MS)
  const data = query.data

  return (
    <QueryGate
      title='Organisations'
      isLoading={query.isLoading || !data}
      error={query.error}
      retry={() => void query.refetch()}
      hint={
        slow
          ? 'The data plane is slow to answer. Still waiting…'
          : 'Asking the data plane for the organisations…'
      }
    >
      {data ? (
        <OrganisationsPage
          rows={data.rows}
          total={pagedTotal(page, pageSize, data.rows.length, data.hasMore)}
          page={page}
          pageSize={pageSize}
          onPage={(next) => update({ page: next === 1 ? undefined : next })}
          onPageSize={(size) =>
            update({ pageSize: size === DEFAULT_PAGE_SIZE ? undefined : size, page: undefined })
          }
          onOpen={(o) => update({ sheet: `org:${o.id}` })}
          onNew={() => update({ sheet: 'neworg' })}
        />
      ) : null}
    </QueryGate>
  )
}
