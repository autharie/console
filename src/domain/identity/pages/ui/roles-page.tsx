import { Box, DataTable, EmptyState, Icon, PageHeader, Pagination, Tag } from '@/components/mockup'
import { Button } from '@/components/ui/button'

import type { RoleSummary } from '../../adapters/iam-result'
import { CodeKey, Muted, Sub } from './form'

type RolesPageProps = {
  rows: RoleSummary[]
  total: number
  page: number
  pageSize: number
  onPage: (page: number) => void
  onPageSize: (size: number) => void
  onOpen: (role: RoleSummary) => void
  onNew: () => void
}

export function RolesPage({
  rows,
  total,
  page,
  pageSize,
  onPage,
  onPageSize,
  onOpen,
  onNew,
}: RolesPageProps) {
  return (
    <>
      <PageHeader
        title='Roles'
        description='Roles of this realm, and the permissions each one grants.'
        actions={
          <Button variant='pri' onClick={onNew}>
            <Icon name='plus' />
            New role
          </Button>
        }
      />
      <Box>
        {rows.length === 0 ? (
          <EmptyState>No role in this realm yet.</EmptyState>
        ) : (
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
                    {r.description ? (
                      <div className='sm:hidden'>
                        <Sub>{r.description}</Sub>
                      </div>
                    ) : null}
                  </>
                ),
              },
              {
                key: 'description',
                header: 'Description',
                hideOnMobile: true,
                cell: (r) => <Muted>{r.description || '—'}</Muted>,
              },
              {
                key: 'permissions',
                header: 'Permissions',
                align: 'right',
                cell: (r) => r.permissions.length,
              },
              {
                key: 'mfa',
                header: 'MFA',
                cell: (r) => (r.requireMfa ? <Tag tone='br'>Required</Tag> : <Muted>—</Muted>),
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
        )}
      </Box>
    </>
  )
}
