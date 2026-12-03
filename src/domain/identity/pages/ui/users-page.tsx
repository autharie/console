import {
  Box,
  DataTable,
  EmptyState,
  FilterBar,
  Icon,
  PageHeader,
  StatusDot,
} from '@/components/mockup'
import { Button } from '@/components/ui/button'
import type { User } from '@/domain/shared/types'
import { fmt } from '@/lib/seeded'

import type { UserFilter } from '../../types'
import { USER_FILTERS } from '../../lib/users'
import { Muted, Strong, Sub, Subtle } from './form'

type UsersPageProps = {
  rows: User[]
  title: string
  query: string
  filter: UserFilter
  page: number
  from: number
  to: number
  totalLabel: number
  pageCount: number
  onQuery: (value: string) => void
  onFilter: (filter: UserFilter) => void
  onPage: (page: number) => void
  onClear: () => void
  onOpen: (user: User) => void
  onImport: () => void
  onNew: () => void
}

export function UsersPage(props: UsersPageProps) {
  const { rows, filter, query, page, pageCount } = props
  return (
    <>
      <PageHeader
        title='Users'
        description={props.title}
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
        segmented={{
          value: filter,
          onValueChange: props.onFilter,
          options: USER_FILTERS,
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
                key: 'mfa',
                header: 'MFA',
                hideOnMobile: true,
                cell: (u) => (u.mfa === '—' ? <Subtle>None</Subtle> : u.mfa),
              },
              {
                key: 'last',
                header: 'Last sign-in',
                hideOnMobile: true,
                cell: (u) => <Muted>{u.lastSignIn}</Muted>,
              },
              {
                key: 'created',
                header: 'Created',
                hideOnMobile: true,
                cell: (u) => <Subtle>{u.created}</Subtle>,
              },
            ]}
            footer={
              <div className='flex items-center justify-between gap-2 border-t border-border p-4 text-[13px]'>
                <span className='text-subtle tabular-nums'>
                  {props.from}–{props.to} of {fmt(props.totalLabel)}
                </span>
                <span className='flex items-center gap-2'>
                  <Button size='sm' disabled={page <= 1} onClick={() => props.onPage(page - 1)}>
                    Previous
                  </Button>
                  <Button
                    size='sm'
                    disabled={page >= pageCount}
                    onClick={() => props.onPage(page + 1)}
                  >
                    Next
                  </Button>
                </span>
              </div>
            }
          />
        ) : (
          <EmptyState>
            No user matches.{' '}
            <Button size='sm' onClick={props.onClear}>
              Clear filters
            </Button>
          </EmptyState>
        )}
      </Box>
    </>
  )
}
