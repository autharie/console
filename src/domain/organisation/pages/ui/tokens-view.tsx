import { Box, DataTable, EmptyState, Icon, PageHeader, Pagination } from '@/components/mockup'
import { Menu, type MenuEntry } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import type { TokenRow } from '../../adapters/api-token'

type TokensViewProps = {
  tokens: ReadonlyArray<TokenRow>
  total: number
  page: number
  pageSize: number
  canManage: boolean
  onCreate: () => void
  menuFor: (token: TokenRow) => ReadonlyArray<MenuEntry>
  onPageChange: (page: number) => void
}

export function TokensView(props: TokensViewProps) {
  return (
    <>
      <PageHeader
        title='API tokens'
        description='For CI and scripts. A token acts with the role it is given.'
        actions={
          <Button variant='pri' disabled={!props.canManage} onClick={props.onCreate}>
            <Icon name='plus' />
            New token
          </Button>
        }
      />
      <Box>
        {props.tokens.length ? (
          <DataTable
            rows={[...props.tokens]}
            rowKey={(t) => t.id}
            columns={[
              {
                key: 'name',
                header: 'Name',
                cell: (t) => <span className='block font-medium'>{t.name}</span>,
              },
              { key: 'role', header: 'Role', cell: (t) => t.role },
              {
                key: 'by',
                header: 'Created by',
                hideOnMobile: true,
                cell: (t) => <span className='text-muted-foreground'>{t.createdBy}</span>,
              },
              {
                key: 'used',
                header: 'Last used',
                hideOnMobile: true,
                cell: (t) => <span className='text-muted-foreground'>{t.lastUsed}</span>,
              },
              {
                key: 'expires',
                header: 'Expires',
                hideOnMobile: true,
                cell: (t) => <span className='text-muted-foreground'>{t.expires}</span>,
              },
              {
                key: 'actions',
                header: '',
                shrink: true,
                cell: (t) => (
                  <Menu
                    items={props.menuFor(t)}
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
          <EmptyState>No token. Create one for your CI.</EmptyState>
        )}
      </Box>
    </>
  )
}
