import { Box, RowList, StatusDot } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Segmented } from '@/components/ui/segmented'
import { cn } from '@/lib/utils'

import { formatClock, formatMs } from '../../logic/format'
import { DURATION_BUCKETS, SERVICE_BG, spansOf } from '../../logic/traces'
import type { Span, Trace, TraceFilter, TraceSort } from '../../types'
import { SearchInput } from './search-input'
import { RowsTable, type RowsColumn } from './rows-table'

export function DurationHistogram({
  counts,
  selected,
  onSelect,
}: {
  counts: number[]
  selected: number | null
  onSelect: (index: number) => void
}) {
  const max = Math.max(1, ...counts)
  return (
    <Box
      title='Duration'
      actions={
        selected !== null ? (
          <Button size='sm' variant='ghost' onClick={() => onSelect(selected)}>
            Clear
          </Button>
        ) : (
          <span className='text-[12.5px] text-subtle'>Click a bar to filter</span>
        )
      }
    >
      <div className='grid grid-cols-7 gap-2 px-4 pt-4 pb-3 max-sm:gap-1 max-sm:p-3'>
        {DURATION_BUCKETS.map((b, i) => {
          const count = counts[i] ?? 0
          const on = selected === i
          const slow = i === 6
          return (
            <button
              key={b.label}
              type='button'
              aria-pressed={on}
              title={`${count} request${count === 1 ? '' : 's'} between ${b.label}`}
              onClick={() => onSelect(i)}
              className={cn(
                'group flex cursor-pointer flex-col gap-1 border-0 bg-transparent p-0 text-left font-mono text-[11px] text-subtle transition-opacity duration-100',
                selected !== null && !on && 'opacity-45'
              )}
            >
              <span className='mb-1 flex h-16 items-end rounded-md bg-surface'>
                <i
                  className={cn(
                    'block min-h-0.5 w-full rounded-t-md transition-colors duration-100',
                    slow ? 'bg-er/35 group-hover:bg-er' : 'bg-brand-container group-hover:bg-brand',
                    on && (slow ? 'bg-er' : 'bg-brand')
                  )}
                  style={{ height: `${Math.max(2, (count / max) * 100).toFixed(0)}%` }}
                />
              </span>
              <b className='font-sans text-sm/4 font-medium text-foreground'>{count}</b>
              <span className='leading-[15px] max-sm:text-[10px]'>{b.label}</span>
            </button>
          )
        })}
      </div>
    </Box>
  )
}

type TraceFiltersProps = {
  query: string
  status: TraceFilter
  sort: TraceSort
  counts: { all: number; err: number; slow: number }
  onQuery: (value: string) => void
  onStatus: (value: TraceFilter) => void
  onSort: (value: TraceSort) => void
}

export function TraceFilters(p: TraceFiltersProps) {
  return (
    <div className='mt-6 mb-3 flex flex-wrap items-center gap-2'>
      <SearchInput
        value={p.query}
        onChange={p.onQuery}
        placeholder='Search operation, trace ID, client'
        label='Search traces'
      />
      <Segmented
        value={p.status}
        onValueChange={p.onStatus}
        options={[
          { value: 'all', label: 'All', count: p.counts.all },
          { value: 'err', label: 'Errors', count: p.counts.err },
          { value: 'slow', label: 'Slow', count: p.counts.slow },
        ]}
      />
      <Segmented
        value={p.sort}
        onValueChange={p.onSort}
        options={[
          { value: 'dur', label: 'Slowest first' },
          { value: 'time', label: 'Latest first' },
        ]}
      />
    </div>
  )
}

export function TraceStatus({ status, code }: { status: Trace['status']; code: string }) {
  return <StatusDot tone={status}>{code}</StatusDot>
}

export function TraceTable({
  rows,
  selectedId,
  max,
  onSelect,
}: {
  rows: Trace[]
  selectedId: string | undefined
  max: number
  onSelect: (id: string) => void
}) {
  const columns: RowsColumn<Trace>[] = [
    {
      key: 'time',
      header: 'Time',
      hideOnMobile: true,
      cell: (t) => <span className='font-mono text-subtle'>{formatClock(t.t, true)}</span>,
    },
    {
      key: 'op',
      header: 'Operation',
      cell: (t) => (
        <>
          <span className='font-mono'>{t.op}</span>
          <span className='block text-[12.5px]/[18px] text-subtle'>
            {t.realm} · {t.client}
          </span>
        </>
      ),
    },
    {
      key: 'duration',
      header: 'Duration',
      align: 'right',
      cell: (t) => (
        <>
          <span className='mr-2 inline-block h-1 w-14 overflow-hidden rounded-[2px] bg-secondary align-middle'>
            <i
              className={cn('block h-full', t.status === 'er' ? 'bg-er' : 'bg-brand')}
              style={{ width: `${((t.duration / max) * 100).toFixed(0)}%` }}
            />
          </span>
          <span className={cn(t.duration >= 1000 && 'text-er')}>{formatMs(t.duration)}</span>
        </>
      ),
    },
    {
      key: 'spans',
      header: 'Spans',
      align: 'right',
      hideOnMobile: true,
      cell: (t) => spansOf(t).length,
    },
    {
      key: 'status',
      header: 'Status',
      cell: (t) => <TraceStatus status={t.status} code={t.code} />,
    },
  ]
  return (
    <RowsTable
      columns={columns}
      rows={rows}
      rowKey={(t) => t.id}
      onRowClick={(t) => onSelect(t.id)}
      isSelected={(t) => t.id === selectedId}
    />
  )
}

export function Waterfall({
  spans,
  duration,
  selected,
  onSelect,
}: {
  spans: Span[]
  duration: number
  selected: number
  onSelect: (index: number) => void
}) {
  const services = [...new Set(spans.map((s) => s.service))]
  const cols =
    'grid-cols-[minmax(0,260px)_minmax(0,1fr)_72px] max-sm:grid-cols-[minmax(0,1fr)_90px_60px]'
  return (
    <Box>
      <div className={cn('grid gap-3 px-4 pt-3 font-mono text-[11px] text-subtle', cols)}>
        <span>Span</span>
        <span className='flex justify-between max-sm:[&>span:nth-child(even)]:hidden'>
          {[0, 0.25, 0.5, 0.75, 1].map((k) => (
            <span key={k}>{formatMs(duration * k)}</span>
          ))}
        </span>
        <span />
      </div>
      <div className='px-4 py-3'>
        {spans.map((s, i) => {
          const on = i === selected
          const bar = s.error && s.depth === 2 ? 'bg-er' : SERVICE_BG[s.service]
          return (
            <div
              key={i}
              tabIndex={0}
              onClick={() => onSelect(i)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return
                e.preventDefault()
                onSelect(i)
              }}
              className={cn(
                '-mx-2 grid h-7 cursor-pointer items-center gap-3 rounded-sm px-2 text-[12.5px] transition-colors duration-100 hover:bg-surface',
                cols,
                on && 'bg-brand-soft'
              )}
            >
              <span
                className={cn(
                  'flex items-center gap-1.5 overflow-hidden font-mono text-ellipsis whitespace-nowrap',
                  on && 'text-brand'
                )}
                style={{ paddingLeft: s.depth * 14 }}
              >
                <i
                  className={cn(
                    'inline-block size-2 flex-none rounded-xs',
                    s.error ? 'bg-er' : SERVICE_BG[s.service]
                  )}
                />
                {s.name}
              </span>
              <span className='relative h-3 rounded-xs bg-muted'>
                <i
                  className={cn('absolute inset-y-0 rounded-xs opacity-85', bar)}
                  style={{
                    left: `${((s.start / duration) * 100).toFixed(1)}%`,
                    width: `${Math.max(0.8, (s.duration / duration) * 100).toFixed(1)}%`,
                  }}
                />
              </span>
              <span className='text-right font-mono text-muted-foreground'>
                {formatMs(Math.max(1, s.duration))}
              </span>
            </div>
          )
        })}
      </div>
      <div className='flex flex-wrap gap-x-[18px] gap-y-2 px-4 pt-1 pb-4 text-[13px] text-muted-foreground'>
        {services.map((k) => (
          <span key={k} className='inline-flex items-center gap-1.5'>
            <i className={cn('inline-block size-2 rounded-xs', SERVICE_BG[k])} />
            {k}
          </span>
        ))}
      </div>
    </Box>
  )
}

export function SpanDetail({
  span,
  duration,
  index,
  total,
}: {
  span: Span
  duration: number
  index: number
  total: number
}) {
  const attrs = Object.entries(span.attrs)
  return (
    <Box
      title='Span'
      actions={
        <span className='text-[12.5px] text-subtle'>
          {index + 1} of {total}
        </span>
      }
    >
      <RowList
        rows={[
          { label: 'Name', value: <span className='font-mono'>{span.name}</span> },
          {
            label: 'Service',
            value: (
              <span className='inline-flex items-center gap-1.5'>
                <i className={cn('inline-block size-2 rounded-xs', SERVICE_BG[span.service])} />
                {span.service}
              </span>
            ),
          },
          { label: 'Starts at', value: '+' + formatMs(span.start) },
          {
            label: 'Duration',
            value: (
              <>
                {formatMs(span.duration)}{' '}
                <span className='text-subtle'>
                  · {((span.duration / duration) * 100).toFixed(0)}% of the request
                </span>
              </>
            ),
          },
          {
            label: 'Status',
            value: span.error ? (
              <StatusDot tone='er'>Error</StatusDot>
            ) : (
              <StatusDot tone='ok'>OK</StatusDot>
            ),
          },
        ]}
      />
      {attrs.length ? (
        <div className='border-t border-border p-4'>
          <div className='mb-2 font-mono text-xs text-subtle'>Attributes</div>
          {attrs.map(([k, v]) => (
            <div
              key={k}
              className='grid grid-cols-[150px_minmax(0,1fr)] gap-3 py-1 font-mono text-[12.5px] [overflow-wrap:anywhere] max-sm:grid-cols-1'
            >
              <span className='text-subtle'>{k}</span>
              <span>{v}</span>
            </div>
          ))}
        </div>
      ) : null}
    </Box>
  )
}
