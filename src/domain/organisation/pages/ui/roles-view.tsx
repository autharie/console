import {
  Box,
  DataTable,
  EmptyState,
  Icon,
  PageHeader,
  Pagination,
  SectionTitle,
} from '@/components/mockup'
import { Menu, type MenuEntry } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import { PERMISSION_MATRIX, ROLE_COLUMNS } from '../../data/org-fixtures'
import type { CustomRole, PermissionRow } from '../../types'

type RolesViewProps = {
  roles: ReadonlyArray<CustomRole>
  total: number
  canManage?: boolean
  page: number
  pageSize: number
  onNewRole: () => void
  menuFor: (role: CustomRole) => ReadonlyArray<MenuEntry>
  onPageChange: (page: number) => void
}

const matrixColumns = [
  { key: 'permission', header: 'Permission', cell: (p: PermissionRow) => p.label },
  ...ROLE_COLUMNS.map((role, i) => ({
    key: role,
    header: role,
    cell: (p: PermissionRow) =>
      p.grants[i] ? (
        <Icon name='check' className='size-4 text-ok' />
      ) : (
        <span className='text-subtle'>—</span>
      ),
  })),
]

export function RolesView(props: RolesViewProps) {
  return (
    <>
      <PageHeader
        title='Roles'
        description='What each role allows. Built-in roles cannot be changed; create a custom role for anything else.'
        actions={
          <Button variant='pri' disabled={props.canManage === false} onClick={props.onNewRole}>
            <Icon name='plus' />
            New role
          </Button>
        }
      />
      <Box>
        <DataTable rows={PERMISSION_MATRIX} rowKey={(p) => p.label} columns={matrixColumns} />
      </Box>
      <SectionTitle title='Custom roles' />
      <Box>
        {props.roles.length ? (
          <DataTable
            rows={[...props.roles]}
            rowKey={(r) => r.id}
            columns={[
              {
                key: 'role',
                header: 'Role',
                cell: (r) => (
                  <>
                    <span className='block font-medium'>{r.name}</span>
                    <span className='block text-[12.5px] text-subtle'>
                      {r.description || 'No description'}
                    </span>
                  </>
                ),
              },
              {
                key: 'permissions',
                header: 'Permissions',
                cell: (r) => (
                  <span className='text-muted-foreground'>
                    {r.permissions.length ? r.permissions.join(', ') : 'None'}
                  </span>
                ),
              },
              { key: 'members', header: 'Members', align: 'right', cell: (r) => String(r.members) },
              {
                key: 'actions',
                header: '',
                shrink: true,
                cell: (r) => (
                  <Menu
                    items={props.menuFor(r)}
                    anchor={
                      <Button variant='ghost' size='sm-icon' aria-label='Actions'>
                        <Icon name='more' />
                      </Button>
                    }
                  />
                ),
              },
            ]}
            footer={
              <Pagination
                page={props.page}
                pageSize={props.pageSize}
                total={props.total}
                onPageChange={props.onPageChange}
              />
            }
          />
        ) : (
          <EmptyState>
            No custom role yet.{' '}
            <Button size='sm' disabled={props.canManage === false} onClick={props.onNewRole}>
              <Icon name='plus' />
              New role
            </Button>
          </EmptyState>
        )}
      </Box>
    </>
  )
}
