import { Box, DataTable, FilterBar, PageHeader, Pagination, type Column } from '@/components/mockup'
import type { Tenant } from '@/domain/shared/types'
import { EmptyRow, NameCell, Status } from './cells'

export type OrganisationFilter = 'all' | 'pilot' | 'sus'

type Props = {
  rows: Tenant[]
  total: number
  q: string
  onQ: (q: string) => void
  filter: OrganisationFilter
  counts: { all: number; pilot: number; sus: number }
  onFilter: (filter: OrganisationFilter) => void
  page: number
  pageSize: number
  onPage: (page: number) => void
  onOpen: (tenant: Tenant) => void
}

const columns: Column<Tenant>[] = [
  {
    key: 'name',
    header: 'Organisation',
    cell: (t) => <NameCell name={t.name} sub={t.slug} subMono />,
  },
  { key: 'plan', header: 'Plan', cell: (t) => t.plan },
  {
    key: 'status',
    header: 'Status',
    cell: (t) => <Status code={t.status} label={t.statusLabel} />,
  },
  { key: 'deployments', header: 'Deployments', align: 'right', cell: (t) => t.deployments },
  { key: 'members', header: 'Members', align: 'right', hideOnMobile: true, cell: (t) => t.members },
]

export function OrganisationsPage(p: Props) {
  return (
    <>
      <PageHeader
        title='Organisations'
        description='Everyone who signed up on this installation.'
      />
      <FilterBar
        search={{ value: p.q, onChange: p.onQ, placeholder: 'Search organisations' }}
        segmented={{
          value: p.filter,
          onValueChange: p.onFilter,
          options: [
            { value: 'all', label: 'All', count: p.counts.all },
            { value: 'pilot', label: 'Pilots', count: p.counts.pilot },
            { value: 'sus', label: 'Suspended', count: p.counts.sus },
          ],
        }}
      />
      <Box>
        {p.total ? (
          <DataTable
            columns={columns}
            rows={p.rows}
            rowKey={(t) => t.id}
            onRowClick={p.onOpen}
            footer={
              <Pagination
                page={p.page}
                pageSize={p.pageSize}
                total={p.total}
                onPageChange={p.onPage}
              />
            }
          />
        ) : (
          <EmptyRow>No organisation matches.</EmptyRow>
        )}
      </Box>
    </>
  )
}
