import {
  Box,
  DataTable,
  PageHeader,
  Pagination,
  Stats,
  StatusDot,
  type Column,
} from '@/components/mockup'
import { cn } from '@/lib/utils'

import { STATUS_LABEL } from '../../data/catalog'
import { duration } from '../../format'
import { hasStaffReply, isOverdue, minutesToDue } from '../../tickets'
import type { Ticket } from '../../types'
import { RequestCell, SeverityCell, TypeCell } from './ticket-cells'

type StaffListViewProps = {
  stats: { open: number; blocked: number; overdue: number; waiting: number }
  rows: Ticket[]
  total: number
  page: number
  pageSize: number
  onPage: (page: number) => void
  onPageSize: (size: number) => void
  onOpen: (ticket: Ticket) => void
}

function DueCell({ ticket }: { ticket: Ticket }) {
  if (ticket.status === 'done' || hasStaffReply(ticket)) {
    return <span className='text-subtle'>Answered</span>
  }
  const minutes = minutesToDue(ticket)
  const late = isOverdue(ticket)
  return (
    <span className={cn(late ? 'text-er' : minutes < 60 ? 'text-wa' : 'text-muted-foreground')}>
      {late ? `Overdue by ${duration(-minutes * 60)}` : `in ${duration(minutes * 60)}`}
    </span>
  )
}

const columns: Column<Ticket>[] = [
  { key: 'request', header: 'Request', cell: (t) => <RequestCell ticket={t} showOrg /> },
  { key: 'org', header: 'Organisation', cell: (t) => t.orgName },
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
      <StatusDot tone={STATUS_LABEL[t.status].tone}>
        {t.status === 'wait' ? 'Awaiting customer' : STATUS_LABEL[t.status].label}
      </StatusDot>
    ),
  },
  {
    key: 'due',
    header: 'First answer due',
    align: 'right',
    hideOnMobile: true,
    cell: (t) => <DueCell ticket={t} />,
  },
]

export function StaffListView(props: StaffListViewProps) {
  const { stats } = props
  return (
    <>
      <PageHeader
        title='Support'
        description='Requests from every organisation, with the context each one sent.'
      />
      <Stats
        items={[
          { label: 'open', value: stats.open, sub: 'to answer' },
          { label: 'production down', value: stats.blocked, sub: 'blocked', tone: 'er' },
          {
            label: 'past the target',
            value: stats.overdue,
            sub: 'no first answer yet',
            tone: 'wa',
          },
          { label: 'awaiting customer', value: stats.waiting },
        ]}
      />
      <div className='mt-6' />
      <Box>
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
              total={props.total}
              onPageChange={props.onPage}
              onPageSizeChange={props.onPageSize}
            />
          }
        />
      </Box>
    </>
  )
}
