import {
  Box,
  DataTable,
  EmptyState,
  Icon,
  PageHeader,
  Pagination,
  SectionTitle,
  StatusDot,
} from '@/components/mockup'
import { Menu, type MenuEntry } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import { PROVIDERS } from '../../data/providers'
import type { Credential, ProviderKey } from '../../types'

type CloudViewProps = {
  credentials: ReadonlyArray<Credential>
  total: number
  page: number
  pageSize: number
  connectMenu: ReadonlyArray<MenuEntry>
  connectable: ReadonlyArray<ProviderKey>
  canManage?: boolean
  credentialMenu: (credential: Credential) => ReadonlyArray<MenuEntry>
  onManage: (credential: Credential) => void
  onConnect: (provider: ProviderKey) => void
  onPageChange: (page: number) => void
}

export function CloudView(props: CloudViewProps) {
  return (
    <>
      <PageHeader
        title='Cloud accounts'
        description='Connect your own cloud to run deployments on a data plane you own.'
        actions={
          <Menu
            items={props.connectMenu}
            anchor={
              <Button variant='pri' aria-haspopup='menu' disabled={props.canManage === false}>
                <Icon name='plus' />
                Connect provider
              </Button>
            }
          />
        }
      />
      <div className='grid grid-cols-3 gap-3 max-[860px]:grid-cols-1'>
        {PROVIDERS.map((p) => {
          const credential = props.credentials.find((c) => c.provider === p.key)
          return (
            <div
              key={p.key}
              className='grid content-start gap-2 rounded-lg border border-border p-4'
            >
              <span className='grid size-8 place-items-center rounded-md bg-muted text-[11px] font-medium'>
                {p.key}
              </span>
              <b className='font-medium'>{p.name}</b>
              {credential ? (
                <StatusDot tone='ok'>Connected</StatusDot>
              ) : (
                <span className='text-[13px] text-subtle'>Not connected</span>
              )}
              <span className='text-[12.5px] text-subtle'>
                {credential ? credential.name : p.setupHint}
              </span>
              <div>
                {credential ? (
                  <Button size='sm' onClick={() => props.onManage(credential)}>
                    Manage
                  </Button>
                ) : (
                  <Button
                    size='sm'
                    disabled={props.canManage === false || !props.connectable.includes(p.key)}
                    onClick={() => props.onConnect(p.key)}
                  >
                    Connect
                  </Button>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <SectionTitle title='Credentials' />
      <Box>
        {props.credentials.length ? (
          <DataTable
            rows={[...props.credentials]}
            rowKey={(c) => c.id}
            onRowClick={props.onManage}
            columns={[
              {
                key: 'name',
                header: 'Name',
                cell: (c) => <span className='font-medium'>{c.name}</span>,
              },
              {
                key: 'provider',
                header: 'Provider',
                cell: (c) => PROVIDERS.find((p) => p.key === c.provider)?.name ?? c.provider,
              },
              {
                key: 'region',
                header: 'Region',
                hideOnMobile: true,
                cell: (c) => <span className='text-muted-foreground'>{c.region}</span>,
              },
              {
                key: 'checked',
                header: 'Last checked',
                hideOnMobile: true,
                cell: (c) => <span className='text-muted-foreground'>{c.lastChecked}</span>,
              },
              {
                key: 'actions',
                header: '',
                shrink: true,
                cell: (c) => (
                  <span onClick={(e) => e.stopPropagation()}>
                    <Menu
                      items={props.credentialMenu(c)}
                      anchor={
                        <Button variant='ghost' size='sm-icon' aria-label='Actions'>
                          <Icon name='more' />
                        </Button>
                      }
                    />
                  </span>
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
          <EmptyState>No credential. Connect a provider to deploy on your own cloud.</EmptyState>
        )}
      </Box>
    </>
  )
}
