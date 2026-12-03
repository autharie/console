import type { ReactElement } from 'react'

import { Box, Callout, DataTable, Icon, Pagination, StatusDot } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import type { Delivery, Endpoint } from '../../types'
import { clockOf, deliveryLabel, endpointName, relativeTime, type Health } from '../../lib/webhooks'
import { Muted, Subtle } from './form'
import { EndpointCell } from './webhooks-head'

export type EndpointRow = {
  endpoint: Endpoint
  health: Health
  rate: number | null
  last: Delivery | undefined
}

export type FailingBanner = { endpoint: Endpoint; last: Delivery | undefined; failed: number }

type EndpointsPageProps = {
  rows: EndpointRow[]
  banners: FailingBanner[]
  total: number
  page: number
  pageSize: number
  onPage: (page: number) => void
  onPageSize: (size: number) => void
  onOpen: (endpoint: Endpoint) => void
  onAdd: () => void
  renderMenu: (endpoint: Endpoint, anchor: ReactElement) => ReactElement
}

export function EndpointsPage({
  rows,
  banners,
  total,
  page,
  pageSize,
  onPage,
  onPageSize,
  onOpen,
  onAdd,
  renderMenu,
}: EndpointsPageProps) {
  return (
    <>
      {banners.map(({ endpoint, last, failed }) => (
        <Callout key={endpoint.id} tone='er' icon='alert' className='mb-4 items-center'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <div className='flex-1'>
              <b className='font-medium'>{endpointName(endpoint)}</b>{' '}
              <Muted>
                answered {last ? deliveryLabel(last) : 'with errors'} on {failed} deliveries in the
                last 24 hours. Deliveries are kept for 14 days.
              </Muted>
            </div>
            <Button size='sm' onClick={() => onOpen(endpoint)}>
              Open endpoint
            </Button>
          </div>
        </Callout>
      ))}
      <Box>
        {total ? (
          <DataTable
            rows={rows}
            rowKey={(r) => r.endpoint.id}
            onRowClick={(r) => onOpen(r.endpoint)}
            columns={[
              {
                key: 'endpoint',
                header: 'Endpoint',
                cell: (r) => <EndpointCell endpoint={r.endpoint} full />,
              },
              {
                key: 'events',
                header: 'Events',
                hideOnMobile: true,
                cell: (r) => (
                  <Muted>
                    {r.endpoint.events.length} event{r.endpoint.events.length > 1 ? 's' : ''}
                  </Muted>
                ),
              },
              {
                key: 'status',
                header: 'Status',
                cell: (r) => <StatusDot tone={r.health.tone}>{r.health.label}</StatusDot>,
              },
              {
                key: 'rate',
                header: 'Success, 24 h',
                align: 'right',
                cell: (r) => (
                  <span className={cn(r.rate !== null && r.rate < 80 && 'text-er')}>
                    {r.rate === null ? '—' : `${r.rate}%`}
                  </span>
                ),
              },
              {
                key: 'last',
                header: 'Last delivery',
                align: 'right',
                hideOnMobile: true,
                cell: (r) =>
                  r.last ? (
                    <Muted>{relativeTime(r.last.at, clockOf(r.last))}</Muted>
                  ) : (
                    <Subtle>Never</Subtle>
                  ),
              },
              {
                key: 'actions',
                header: '',
                shrink: true,
                cell: (r) => (
                  <span onClick={(e) => e.stopPropagation()}>
                    {renderMenu(
                      r.endpoint,
                      <Button
                        variant='ghost'
                        size='sm-icon'
                        aria-label='Actions'
                        aria-haspopup='menu'
                      >
                        <Icon name='more' />
                      </Button>
                    )}
                  </span>
                ),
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
        ) : (
          <div className='px-5 py-12 text-center text-[13.5px] text-muted-foreground'>
            <b className='mb-1.5 block text-[15px] font-medium text-foreground'>No endpoint yet</b>
            Add a URL to be told when users sign up, sign in or change.
            <div className='mt-4'>
              <Button variant='pri' onClick={onAdd}>
                <Icon name='plus' />
                Add endpoint
              </Button>
            </div>
          </div>
        )}
      </Box>
    </>
  )
}
