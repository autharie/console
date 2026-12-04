import { useState } from 'react'

import { useIdentityUsersPage, useRealm, useSlowWait } from '@/api/identity.api'

import { pagedTotal } from '../../adapters/application'
import { UsersPage } from '../ui/users-page'
import { useRealmIds } from './hooks'
import { QueryGate } from './query-state'
import { DEFAULT_PAGE_SIZE, parseUsers } from './search'
import { useSearchState, useSheetFromUrl } from './url'

const SLOW_AFTER_MS = 20_000

export function UsersFeature() {
  const { realmId } = useRealmIds()
  const [search, update] = useSearchState(parseUsers)
  useSheetFromUrl(search.sheet)
  const realm = useRealm(realmId)
  const pageSize = search.pageSize ?? DEFAULT_PAGE_SIZE
  const page = search.page ?? 1
  const query = search.q ?? ''
  const users = useIdentityUsersPage(page, pageSize, query)
  const slow = useSlowWait(users.isLoading, SLOW_AFTER_MS)
  const [text, setText] = useState(query)
  const [seenQuery, setSeenQuery] = useState(search.q)
  if (seenQuery !== search.q) {
    setSeenQuery(search.q)
    setText(search.q ?? '')
  }
  const data = users.data

  return (
    <QueryGate
      title='Users'
      isLoading={users.isLoading || !data}
      error={users.error}
      retry={() => void users.refetch()}
      hint={
        slow
          ? 'The data plane is slow to answer. Still waiting…'
          : 'Asking the data plane for the users…'
      }
    >
      {data ? (
        <UsersPage
          rows={data.rows}
          description={`Everyone who can sign in to realm ${realm?.name ?? ''}.`}
          query={text}
          total={pagedTotal(page, pageSize, data.rows.length, data.hasMore)}
          page={page}
          pageSize={pageSize}
          onQuery={(value) => {
            setText(value)
            update({ q: value || undefined, page: undefined }, { replace: true })
          }}
          onPage={(next) => update({ page: next === 1 ? undefined : next })}
          onPageSize={(size) =>
            update({ pageSize: size === DEFAULT_PAGE_SIZE ? undefined : size, page: undefined })
          }
          onClear={() => update({ q: undefined, page: undefined })}
          onOpen={(u) => update({ sheet: `user:${u.id}` })}
          onImport={() => update({ sheet: 'importcsv' })}
          onNew={() => update({ sheet: 'newuser' })}
        />
      ) : null}
    </QueryGate>
  )
}
