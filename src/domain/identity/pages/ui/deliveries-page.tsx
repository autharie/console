import { Box, Callout, DataTable, EmptyState, Icon, Tag } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Segmented } from '@/components/ui/segmented'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { fmt } from '@/lib/seeded'

import type { Delivery, DeliveryRange, DeliveryStatus, Endpoint } from '../../types'
import {
  clockOf,
  deliveryDate,
  endpointName,
  formatDuration,
  relativeTime,
} from '../../lib/webhooks'
import { Mono, Muted, CodeKey, Sub } from './form'
import { REDO_PATH } from './paths'
import { RangeSegments } from './range-segments'
import { DeliveryStatusDot, EndpointCell } from './webhooks-head'

export type StatusFilter = 'all' | DeliveryStatus

type DeliveriesPageProps = {
  endpoints: Endpoint[]
  endpointId: string
  status: StatusFilter
  range: DeliveryRange
  from?: string
  to?: string
  rangeLabel: string
  counts: Record<StatusFilter, number>
  replayableCount: number
  rows: Array<{ delivery: Delivery; endpoint: Endpoint }>
  selected: string[]
  page: number
  pages: number
  pageSize: number
  total: number
  from_: number
  to_: number
  onEndpoint: (id: string) => void
  onStatus: (status: StatusFilter) => void
  onRange: (range: Exclude<DeliveryRange, 'custom'>) => void
  onCustomRange: (from: string, to: string) => void
  onPage: (page: number) => void
  onPageSize: (size: number) => void
  onReset: () => void
  onToggle: (id: string, on: boolean) => void
  onTogglePage: (on: boolean) => void
  onClear: () => void
  onReplayAll: () => void
  onReplaySelected: () => void
  onOpen: (delivery: Delivery) => void
}

const RANGES = [
  { value: '24h', label: '24 h' },
  { value: '7d', label: '7 days' },
  { value: '14d', label: '14 days' },
] as const

const stop = (e: { stopPropagation: () => void }) => e.stopPropagation()

export function DeliveriesPage(props: DeliveriesPageProps) {
  const { rows, selected, counts } = props
  const failedOnPage = rows.filter((r) => r.delivery.status !== 'ok')
  const allChecked =
    failedOnPage.length > 0 && failedOnPage.every((r) => selected.includes(r.delivery.id))
  return (
    <>
      <p className='m-0 mb-3 text-[12.5px] text-subtle'>
        Only 200 and 201 count as success. Any other answer, or no answer, is a failure and can be
        replayed.
      </p>
      <div className='mb-3 flex flex-wrap items-center gap-2'>
        <div className='w-[260px] max-sm:w-full'>
          <Select value={props.endpointId} onValueChange={props.onEndpoint}>
            <SelectTrigger size='sm' aria-label='Endpoint'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>All endpoints</SelectItem>
              {props.endpoints.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  {endpointName(e)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Segmented
          value={props.status}
          onValueChange={props.onStatus}
          options={[
            { value: 'all', label: 'All', count: counts.all },
            { value: 'ok', label: 'Succeeded', count: counts.ok },
            { value: 'er', label: 'Failed', count: counts.er },
            { value: 'wa', label: 'Retrying', count: counts.wa },
          ]}
        />
        <div className='ml-auto flex gap-2'>
          {props.replayableCount && props.status !== 'ok' ? (
            <Button onClick={props.onReplayAll}>
              <Icon d={REDO_PATH} />
              Replay {props.replayableCount} failed
            </Button>
          ) : null}
        </div>
        <RangeSegments
          ariaLabel='Date range'
          value={props.range}
          options={RANGES}
          onChange={props.onRange}
          custom={{
            active: props.range === 'custom',
            label: props.rangeLabel,
            from: props.from,
            to: props.to,
            historyDays: 14,
            onApply: props.onCustomRange,
          }}
        />
      </div>
      {selected.length ? (
        <Callout tone='in' icon='info' className='mb-3 items-center'>
          <div className='flex flex-wrap items-center gap-2'>
            <div className='flex-1'>
              <b className='font-medium'>{selected.length}</b> selected
            </div>
            <Button size='sm' variant='pri' onClick={props.onReplaySelected}>
              <Icon d={REDO_PATH} />
              Replay {selected.length}
            </Button>
            <Button size='sm' variant='ghost' onClick={props.onClear}>
              Clear
            </Button>
          </div>
        </Callout>
      ) : null}
      <Box>
        {rows.length ? (
          <DataTable
            rows={rows}
            rowKey={(r) => r.delivery.id}
            onRowClick={(r) => props.onOpen(r.delivery)}
            columns={[
              {
                key: 'select',
                shrink: true,
                header: (
                  <Checkbox
                    aria-label='Select the failed deliveries of this page'
                    checked={allChecked}
                    disabled={!failedOnPage.length}
                    onCheckedChange={props.onTogglePage}
                  />
                ),
                cell: (r) =>
                  r.delivery.status === 'ok' ? null : (
                    <span onClick={stop}>
                      <Checkbox
                        aria-label='Select this delivery'
                        checked={selected.includes(r.delivery.id)}
                        onCheckedChange={(on) => props.onToggle(r.delivery.id, on)}
                      />
                    </span>
                  ),
              },
              {
                key: 'date',
                header: 'Date',
                cell: ({ delivery: d }) => (
                  <>
                    <Mono>{deliveryDate(d.at)}</Mono>
                    <Sub>
                      {relativeTime(d.at, clockOf(d))}
                      {d.replays ? ` · replayed ×${d.replays}` : ''}
                    </Sub>
                  </>
                ),
              },
              { key: 'event', header: 'Event', cell: (r) => <CodeKey>{r.delivery.event}</CodeKey> },
              {
                key: 'endpoint',
                header: 'Endpoint',
                hideOnMobile: true,
                cell: (r) => <EndpointCell endpoint={r.endpoint} />,
              },
              {
                key: 'status',
                header: 'Status',
                cell: (r) => <DeliveryStatusDot delivery={r.delivery} />,
              },
              {
                key: 'duration',
                header: 'Duration',
                align: 'right',
                hideOnMobile: true,
                cell: ({ delivery: d }) => (
                  <span className={d.ms >= 5000 ? 'text-er' : 'text-muted-foreground'}>
                    {formatDuration(d.ms)}
                  </span>
                ),
              },
              {
                key: 'attempt',
                header: 'Attempt',
                align: 'right',
                hideOnMobile: true,
                cell: ({ delivery: d }) => (
                  <span className={d.attempts > 1 ? 'text-wa' : 'text-muted-foreground'}>
                    {d.attempts}
                    {d.attempts > 1 ? ' · retried' : ''}
                  </span>
                ),
              },
              {
                key: 'recovered',
                header: '',
                shrink: true,
                cell: (r) =>
                  r.delivery.replayResult === 'ok' ? <Tag tone='ok'>Recovered</Tag> : null,
              },
            ]}
          />
        ) : (
          <EmptyState>
            No delivery matches these filters.{' '}
            <Button size='sm' onClick={props.onReset}>
              Reset filters
            </Button>
          </EmptyState>
        )}
      </Box>
      <div className='mt-3 flex flex-wrap items-center justify-between gap-3 text-[13px]'>
        <span className='text-subtle'>
          {props.total ? `${props.from_}–${props.to_} of ${fmt(props.total)}` : '0 deliveries'}
        </span>
        <span className='flex flex-wrap items-center gap-2'>
          <span className='text-subtle'>Rows</span>
          <div className='w-[84px]'>
            <Select
              value={String(props.pageSize)}
              onValueChange={(v) => props.onPageSize(Number(v))}
            >
              <SelectTrigger aria-label='Rows per page'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['10', '25', '50'].map((n) => (
                  <SelectItem key={n} value={n}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Muted>
            Page {props.page} of {props.pages}
          </Muted>
          <Button size='sm' disabled={props.page <= 1} onClick={() => props.onPage(props.page - 1)}>
            Previous
          </Button>
          <Button
            size='sm'
            disabled={props.page >= props.pages}
            onClick={() => props.onPage(props.page + 1)}
          >
            Next
          </Button>
        </span>
      </div>
    </>
  )
}
