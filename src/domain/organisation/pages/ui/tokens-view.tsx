import { Box, DataTable, EmptyState, Icon, PageHeader, Pagination, Tag } from '@/components/mockup'
import { Menu, type MenuEntry } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import type { ApiToken } from '../../types'

type TokensViewProps = {
  tokens: ReadonlyArray<ApiToken>
  total: number
  page: number
  pageSize: number
  onCreate: () => void
  menuFor: (token: ApiToken) => ReadonlyArray<MenuEntry>
  onPageChange: (page: number) => void
}

export function TokensView(props: TokensViewProps) {
  return (
    <>
      <PageHeader
        title='API tokens'
        description='For CI and scripts. A token acts with the role it is given.'
        actions={
          <Button variant='pri' onClick={props.onCreate}>
            <Icon name='plus' />
            Create token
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
                cell: (t) => (
                  <>
                    <span className='block font-medium'>{t.name}</span>
                    <span className='block font-mono text-[12.5px] text-subtle'>
                      aut_{t.name.slice(0, 3)}••••••
                    </span>
                  </>
                ),
              },
              { key: 'role', header: 'Role', cell: (t) => t.role },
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
                cell: (t) =>
                  t.expires === 'Dec 9, 2026' ? (
                    <Tag tone='wa'>Expires in 7 days</Tag>
                  ) : (
                    <span className='text-muted-foreground'>{t.expires}</span>
                  ),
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
