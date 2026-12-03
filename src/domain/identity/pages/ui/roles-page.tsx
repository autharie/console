import type { ReactElement } from 'react'

import {
  Box,
  DataTable,
  Icon,
  PageHeader,
  Pagination,
  SectionTitle,
  Tag,
} from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { fmt } from '@/lib/seeded'

import type { IdentityRole } from '../../types'
import { CodeKey, Subtle, Sub } from './form'

type RolesPageProps = {
  rows: IdentityRole[]
  total: number
  page: number
  pageSize: number
  defaultRoles: string[]
  onPage: (page: number) => void
  onPageSize: (size: number) => void
  onOpen: (role: IdentityRole) => void
  onNew: () => void
  onRemoveDefault: (name: string) => void
  addDefaultAnchor: ReactElement
}

export function RolesPage({
  rows,
  total,
  page,
  pageSize,
  defaultRoles,
  onPage,
  onPageSize,
  onOpen,
  onNew,
  onRemoveDefault,
  addDefaultAnchor,
}: RolesPageProps) {
  return (
    <>
      <PageHeader
        title='Roles'
        description='Roles end up in tokens; applications use them to decide what a user may do.'
        actions={
          <Button variant='pri' onClick={onNew}>
            <Icon name='plus' />
            New role
          </Button>
        }
      />
      <Box>
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          onRowClick={onOpen}
          columns={[
            {
              key: 'role',
              header: 'Role',
              cell: (r) => (
                <>
                  <CodeKey>{r.name}</CodeKey>
                  {r.includes.length ? <Sub>includes {r.includes.join(', ')}</Sub> : null}
                </>
              ),
            },
            {
              key: 'description',
              header: 'Description',
              cell: (r) => <span className='text-muted-foreground'>{r.description}</span>,
            },
            { key: 'users', header: 'Users', align: 'right', cell: (r) => fmt(r.users) },
            {
              key: 'used',
              header: 'Used by',
              hideOnMobile: true,
              cell: (r) => <Subtle>{r.usedBy}</Subtle>,
            },
          ]}
          footer={
            <Pagination
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={onPage}
              onPageSizeChange={total > 10 ? onPageSize : undefined}
            />
          }
        />
      </Box>
      <SectionTitle title='Default roles' description='Given to every new user.' />
      <Box>
        <div className='flex flex-wrap items-center gap-2 p-4'>
          {defaultRoles.length ? (
            defaultRoles.map((name) => (
              <Tag
                key={name}
                tone='br'
                onRemove={() => onRemoveDefault(name)}
                removeLabel={`Remove ${name} from default roles`}
              >
                {name}
              </Tag>
            ))
          ) : (
            <span className='text-[13px] text-subtle'>None. New users get no role.</span>
          )}
          {addDefaultAnchor}
        </div>
      </Box>
    </>
  )
}
