import { useStaffTickets } from '@/api/support.api'
import { paginate } from '@/components/mockup'
import { go, platformPath, withSearch } from '@/lib/nav'

import { toQuery, type PageSearch } from '../../search'
import { sortForStaff, staffStats } from '../../tickets'
import { StaffListView } from '../ui/staff-list-view'

const DEFAULT_PAGE_SIZE = 10

export function StaffSupportPage({ search }: { search: PageSearch }) {
  const tickets = useStaffTickets().data
  if (!tickets) return null

  const pageSize = search.pageSize ?? DEFAULT_PAGE_SIZE
  const sorted = sortForStaff(tickets)
  const { rows } = paginate(sorted, search.page ?? 1, pageSize)
  const update = (patch: PageSearch) =>
    go(withSearch(platformPath('support'), toQuery({ ...search, ...patch })))

  return (
    <StaffListView
      stats={staffStats(tickets)}
      rows={rows}
      total={sorted.length}
      page={search.page ?? 1}
      pageSize={pageSize}
      onPage={(page) => update({ page: page === 1 ? undefined : page })}
      onPageSize={(size) =>
        update({ pageSize: size === DEFAULT_PAGE_SIZE ? undefined : size, page: undefined })
      }
      onOpen={(t) => go(platformPath(`support/${t.id}`))}
    />
  )
}
