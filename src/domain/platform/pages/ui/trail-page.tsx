import { Box, PageHeader, Pagination, Timeline } from '@/components/mockup'
import type { TrailEntry } from '../../types'
import { EmptyRow } from './cells'

type Props = {
  rows: TrailEntry[]
  total: number
  page: number
  pageSize: number
  onPage: (page: number) => void
}

export function TrailPage(p: Props) {
  return (
    <>
      <PageHeader
        title='Trail'
        description='What staff did on the fleet: registering, draining, re-issuing credentials, changing an organisation.'
      />
      <Box>
        {p.total ? (
          <>
            <Timeline
              items={p.rows.map((t) => ({
                icon: t.icon,
                name: t.title,
                sub: t.detail,
                time: t.time,
              }))}
            />
            <Pagination
              page={p.page}
              pageSize={p.pageSize}
              total={p.total}
              onPageChange={p.onPage}
            />
          </>
        ) : (
          <EmptyRow>Nothing on the fleet yet.</EmptyRow>
        )}
      </Box>
    </>
  )
}
