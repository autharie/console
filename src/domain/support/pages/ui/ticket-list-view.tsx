import { NavLink } from '@/components/shell/nav-link'
import {
  Box,
  DataTable,
  EmptyState,
  FilterBar,
  Icon,
  PageHeader,
  Pagination,
  SearchInput,
  StatusDot,
  type Column,
} from '@/components/mockup'
import { Button } from '@/components/ui/button'
import type { Target } from '@/lib/nav'

import { STATUS_LABEL } from '../../data/catalog'
import { relative } from '../../format'
import type { StatusFilter, Ticket, TypeFilter } from '../../types'
import { RequestCell, SeverityCell, TypeCell } from './ticket-cells'
import { SelectField } from './select-field'

type Counts = Record<StatusFilter, number>

type TicketListViewProps = {
  orgName: string
  newTarget: Target
  counts: Counts
  rows: Ticket[]
  matching: number
  status: StatusFilter
  type: TypeFilter
  q: string
  page: number
  pageSize: number
  onStatus: (status: StatusFilter) => void
  onType: (type: TypeFilter) => void
  onQuery: (q: string) => void
  onReset: () => void
  onPage: (page: number) => void
  onPageSize: (size: number) => void
  onOpen: (ticket: Ticket) => void
}

const TYPE_OPTIONS = [
  ['all', 'All types'],
  ['org', 'Organisation'],
  ['dep', 'Deployment'],
] as const

const columns: Column<Ticket>[] = [
  { key: 'request', header: 'Request', cell: (t) => <RequestCell ticket={t} /> },
  { key: 'type', header: 'Type', cell: (t) => <TypeCell ticket={t} /> },
  {
    key: 'severity',
    header: 'Severity',
    hideOnMobile: true,
    cell: (t) => <SeverityCell ticket={t} />,
  },
  {
    key: 'status',
    header: 'Status',
    cell: (t) => (
      <StatusDot tone={STATUS_LABEL[t.status].tone}>{STATUS_LABEL[t.status].label}</StatusDot>
    ),
  },
  {
    key: 'updated',
    header: 'Updated',
    align: 'right',
    hideOnMobile: true,
    cell: (t) => <span className='text-muted-foreground'>{relative(t.updatedAt)}</span>,
  },
]

function NewRequestButton({ target }: { target: Target }) {
  return (
    <Button variant='pri' asChild>
      <NavLink dest={target}>
        <Icon name='plus' />
        New request
      </NavLink>
    </Button>
  )
}

export function TicketListView(props: TicketListViewProps) {
  const { counts, newTarget } = props
  return (
    <>
      <PageHeader
        title='Support'
        description={`Every request of ${props.orgName}, about the organisation or about a deployment.`}
        actions={<NewRequestButton target={newTarget} />}
      />
      {counts.all ? (
        <>
          <FilterBar
            segmented={{
              value: props.status,
              onValueChange: props.onStatus,
              options: [
                { value: 'all', label: 'All', count: counts.all },
                { value: 'open', label: 'Open', count: counts.open },
                { value: 'wait', label: 'Awaiting you', count: counts.wait },
                { value: 'done', label: 'Resolved', count: counts.done },
              ],
            }}
          >
            <div className='w-[190px]'>
              <SelectField
                label='Type'
                value={props.type}
                options={TYPE_OPTIONS}
                onChange={(v) => props.onType(v as TypeFilter)}
              />
            </div>
            <SearchInput
              value={props.q}
              onChange={props.onQuery}
              placeholder='Search requests'
              className='w-[min(260px,100%)]'
            />
          </FilterBar>
          <Box>
            {props.matching ? (
              <DataTable
                clickable
                columns={columns}
                rows={props.rows}
                rowKey={(t) => t.id}
                onRowClick={props.onOpen}
                footer={
                  <Pagination
                    page={props.page}
                    pageSize={props.pageSize}
                    total={props.matching}
                    onPageChange={props.onPage}
                    onPageSizeChange={props.onPageSize}
                  />
                }
              />
            ) : (
              <EmptyState>
                No request matches.{' '}
                <Button size='sm' onClick={props.onReset}>
                  Reset filters
                </Button>
              </EmptyState>
            )}
          </Box>
        </>
      ) : (
        <Box>
          <div className='px-5 py-12 text-center text-[13.5px] text-muted-foreground'>
            <b className='mb-1.5 block text-[15px] text-foreground'>No request yet</b>
            Ask about the organisation or about a deployment.
            <div className='mt-4'>
              <NewRequestButton target={newTarget} />
            </div>
          </div>
        </Box>
      )}
    </>
  )
}
