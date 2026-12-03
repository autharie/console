import { useState } from 'react'

import { useOrganisations } from '@/api/shared.api'
import { useTickets } from '@/api/support.api'
import { paginate } from '@/components/mockup'
import { go, orgPath, withSearch } from '@/lib/nav'

import { countStatus, filterTickets } from '../../tickets'
import { toQuery, type SupportListSearch } from '../../search'
import type { StatusFilter, Ticket, TypeFilter } from '../../types'
import { TicketListView } from '../ui/ticket-list-view'

const DEFAULT_PAGE_SIZE = 10

type Props = { orgId: string; search: SupportListSearch }

export function SupportListPage({ orgId, search }: Props) {
  const tickets = useTickets().data
  const organisations = useOrganisations().data
  const [query, setQuery] = useState(search.q ?? '')
  const [syncedQ, setSyncedQ] = useState(search.q)
  if (syncedQ !== search.q) {
    setSyncedQ(search.q)
    setQuery(search.q ?? '')
  }

  if (!tickets) return null

  const status: StatusFilter = search.status ?? 'all'
  const type: TypeFilter = search.type ?? 'all'
  const q = search.q ?? ''
  const mine = tickets.filter((t) => t.orgId === orgId)
  const matching = filterTickets(mine, { status, type, q })
  const pageSize = search.pageSize ?? DEFAULT_PAGE_SIZE
  const { rows } = paginate(matching, search.page ?? 1, pageSize)

  const update = (patch: Partial<SupportListSearch>, replace = false) =>
    go(withSearch(orgPath(orgId, 'support'), toQuery({ ...search, ...patch })), { replace })
  const filter = (patch: Partial<SupportListSearch>) => update({ ...patch, page: undefined })

  const counts: Record<StatusFilter, number> = {
    all: mine.length,
    open: countStatus(mine, 'open'),
    wait: countStatus(mine, 'wait'),
    done: countStatus(mine, 'done'),
  }

  return (
    <TicketListView
      orgName={organisations?.find((o) => o.id === orgId)?.name ?? ''}
      newTarget={orgPath(orgId, 'support/new')}
      counts={counts}
      rows={rows}
      matching={matching.length}
      status={status}
      type={type}
      q={query}
      page={search.page ?? 1}
      pageSize={pageSize}
      onStatus={(v) => filter({ status: v === 'all' ? undefined : v })}
      onType={(v) => filter({ type: v === 'all' ? undefined : v })}
      onQuery={(v) => {
        setQuery(v)
        update({ q: v || undefined, page: undefined }, true)
      }}
      onReset={() => update({ status: undefined, type: undefined, q: undefined, page: undefined })}
      onPage={(page) => update({ page: page === 1 ? undefined : page })}
      onPageSize={(size) =>
        update({ pageSize: size === DEFAULT_PAGE_SIZE ? undefined : size, page: undefined })
      }
      onOpen={(t: Ticket) => go(orgPath(orgId, `support/${t.id}`))}
    />
  )
}
