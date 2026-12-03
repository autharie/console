import {
  Box,
  DataTable,
  EmptyState,
  FilterBar,
  Icon,
  PageHeader,
  Pagination,
  StatusDot,
} from '@/components/mockup'
import { Button } from '@/components/ui/button'
import type { User } from '@/domain/shared/types'

import { Strong, Sub, Subtle } from './form'

type UsersPageProps = {
  rows: User[]
  description: string
  query: string
  total: number
  page: number
  pageSize: number
  onQuery: (value: string) => void
  onPage: (page: number) => void
  onPageSize: (size: number) => void
  onClear: () => void
  onOpen: (user: User) => void
  onImport: () => void
  onNew: () => void
}

export function UsersPage(props: UsersPageProps) {
  const { rows, query, page, pageSize, total } = props
  return (
    <>
      <PageHeader
        title='Users'
        description={props.description}
        actions={
          <>
            <Button onClick={props.onImport}>Import CSV</Button>
            <Button variant='pri' onClick={props.onNew}>
              <Icon name='plus' />
              Create user
            </Button>
          </>
        }
      />
      <FilterBar
        search={{
          value: query,
          onChange: props.onQuery,
          placeholder: 'Search by email or name',
          className: 'w-[min(300px,100%)]',
        }}
      />
      <Box>
        {rows.length ? (
          <DataTable
            rows={rows}
            rowKey={(u) => u.id}
            onRowClick={props.onOpen}
            columns={[
              {
                key: 'user',
                header: 'User',
                cell: (u) => (
                  <>
                    <Strong>{u.name}</Strong>
                    <Sub>{u.email}</Sub>
                  </>
                ),
              },
              {
                key: 'status',
                header: 'Status',
                cell: (u) => <StatusDot tone={u.status}>{u.statusLabel}</StatusDot>,
              },
              {
                key: 'created',
                header: 'Created',
                hideOnMobile: true,
                cell: (u) => <Subtle>{u.created}</Subtle>,
              },
            ]}
            footer={
              <Pagination
                page={page}
                pageSize={pageSize}
                total={total}
                onPageChange={props.onPage}
                onPageSizeChange={total > 10 ? props.onPageSize : undefined}
              />
            }
          />
        ) : (
          <EmptyState>
            No user matches.{' '}
            <Button size='sm' onClick={props.onClear}>
              Clear search
            </Button>
          </EmptyState>
        )}
      </Box>
    </>
  )
}
