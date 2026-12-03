import { useState } from 'react'

import { useBindIdentityClient, useIdentityUsers, useRealm } from '@/api/identity.api'
import { fmt } from '@/lib/seeded'

import { filterUsers, realmUserCount } from '../../lib/users'
import { UsersPage } from '../ui/users-page'
import { paging, useRealmIds } from './hooks'
import { USERS_PAGE_SIZE, parseUsers } from './search'
import { useSearchState, useSheetFromUrl } from './url'

export function UsersFeature() {
  useBindIdentityClient()
  const { realmId } = useRealmIds()
  const [search, update] = useSearchState(parseUsers)
  useSheetFromUrl(search.sheet)
  const users = useIdentityUsers().data ?? []
  const realm = useRealm(realmId)
  const [text, setText] = useState(search.q ?? '')
  const [seenQuery, setSeenQuery] = useState(search.q)
  if (seenQuery !== search.q) {
    setSeenQuery(search.q)
    setText(search.q ?? '')
  }

  const filter = search.filter ?? 'all'
  const query = search.q ?? ''
  const matches = filterUsers(users, filter, query)
  const page = paging(matches, search, update, USERS_PAGE_SIZE)
  const from = (page.page - 1) * page.pageSize + 1
  const totalLabel = filter === 'all' && !query ? realmUserCount(users) : matches.length

  return (
    <UsersPage
      rows={page.rows}
      title={`${fmt(realmUserCount(users))} users in realm ${realm?.name ?? ''}.`}
      query={text}
      filter={filter}
      page={page.page}
      from={from}
      to={from - 1 + page.rows.length}
      totalLabel={totalLabel}
      pageCount={page.pageCount}
      onQuery={(value) => {
        setText(value)
        update({ q: value || undefined, page: undefined }, { replace: true })
      }}
      onFilter={(next) =>
        update({ filter: next === 'all' ? undefined : next }, { resetPage: true })
      }
      onPage={page.onPage}
      onClear={() => update({ q: undefined, filter: undefined, page: undefined })}
      onOpen={(u) => update({ sheet: `user:${u.id}` })}
      onImport={() => update({ sheet: 'importcsv' })}
      onNew={() => update({ sheet: 'newuser' })}
    />
  )
}
