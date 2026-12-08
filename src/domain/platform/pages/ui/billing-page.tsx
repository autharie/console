import type { ReactNode } from 'react'

import { Box, Chart, DataTable, EmptyState, PageHeader, type Column } from '@/components/mockup'
import { Segmented } from '@/components/ui/segmented'
import { cn } from '@/lib/utils'
import {
  REVENUE_DAYS,
  type Revenue,
  type RevenueDays,
  type RevenueOffer,
} from '../../adapters/revenue'
import {
  dayLabel,
  eur,
  eventRows,
  isEmptyRevenue,
  movementRows,
  seriesPoints,
  tilesOf,
  type Delta,
  type MovementRow,
  type Tiles,
} from '../../billing-view'
import { GraphTile, GraphTiles, Sparkline } from './graphics'

type Props = {
  days: RevenueDays
  onDays: (days: RevenueDays) => void
  revenue: Revenue | undefined
  state: ReactNode
  exits: ReactNode
}

const DAY_OPTIONS = REVENUE_DAYS.map((d) => ({ value: String(d), label: `${d} days` }))

const deltaClass = (delta: Delta) =>
  delta.tone === 'ok' ? 'text-ok' : delta.tone === 'er' ? 'text-er' : 'text-subtle'

function Figure({
  label,
  figure,
  caption,
  children,
}: {
  label: string
  figure: Tiles['mrr']
  caption: string
  children?: ReactNode
}) {
  return (
    <GraphTile label={label}>
      <div className='mt-1 flex items-center gap-2.5'>
        <b className='text-xl/7 font-medium tabular-nums'>{figure.value}</b>
        <span
          className={cn('rounded-sm bg-secondary px-1.5 text-[12.5px]/5', deltaClass(figure.delta))}
        >
          {figure.delta.text}
        </span>
      </div>
      <span className='text-[12.5px] text-subtle'>{caption}</span>
      {children}
    </GraphTile>
  )
}

function Movement({ rows }: { rows: MovementRow[] }) {
  const mx = Math.max(...rows.map((r) => r.minor), 1)
  return (
    <div className='flex flex-col gap-3.5 p-4'>
      {rows.map((r, i) => (
        <div key={r.label}>
          {i === rows.length - 1 ? <div className='mb-3.5 h-px bg-border' /> : null}
          <div className='grid grid-cols-[96px_1fr_84px] items-center gap-3 text-[13px]'>
            <span>{r.label}</span>
            <div className='h-1 overflow-hidden rounded-xs bg-secondary'>
              <i
                className={cn('block h-full rounded-[3px]', r.tone)}
                style={{ width: `${Math.max(2, (r.minor / mx) * 100)}%` }}
              />
            </div>
            <b
              className={cn(
                'text-right font-medium tabular-nums',
                r.minor === 0 ? '' : r.sign < 0 ? 'text-er' : 'text-ok'
              )}
            >
              {r.minor === 0 ? '' : r.sign < 0 ? '−' : '+'}
              {eur(r.minor)}
            </b>
          </div>
        </div>
      ))}
    </div>
  )
}

const OFFER_COLUMNS = (total: number): Column<RevenueOffer>[] => [
  {
    key: 'offer',
    header: 'Offer',
    cell: (r) => <span className='font-medium'>{r.name}</span>,
  },
  { key: 'price', header: 'List price', align: 'right', cell: (r) => eur(r.monthlyPriceMinor) },
  {
    key: 'subscriptions',
    header: 'Subscriptions',
    align: 'right',
    cell: (r) => r.subscriptions.toLocaleString('en-US'),
  },
  {
    key: 'customers',
    header: 'Customers',
    align: 'right',
    cell: (r) => r.customers.toLocaleString('en-US'),
  },
  { key: 'mrr', header: 'MRR', align: 'right', cell: (r) => eur(r.mrrMinor) },
  {
    key: 'share',
    header: 'Share',
    cell: (r) => {
      const share = total > 0 ? (r.mrrMinor / total) * 100 : 0
      return (
        <>
          <span className='mr-2 inline-block h-1.5 w-[100px] overflow-hidden rounded-[3px] bg-muted align-middle'>
            <i className='block h-full bg-brand' style={{ width: `${share}%` }} />
          </span>
          <span className='text-[12.5px] text-subtle'>{Math.round(share)}%</span>
        </>
      )
    },
  },
]

function Figures({ revenue }: { revenue: Revenue }) {
  const tiles = tilesOf(revenue)
  const pts = seriesPoints(revenue.series)
  const caption = `vs ${revenue.days} days ago`
  return (
    <>
      <GraphTiles>
        <Figure label='MRR' figure={tiles.mrr} caption={caption}>
          {pts.length > 1 ? <Sparkline pts={pts} /> : null}
        </Figure>
        <Figure label='ARR' figure={tiles.arr} caption={caption} />
        <Figure label='ARPA' figure={tiles.arpa} caption={`per paying customer, ${caption}`} />
        <Figure label='Paying customers' figure={tiles.customers} caption={caption} />
      </GraphTiles>
      <div className='mt-6'>
        <Box title='Evolution'>
          {pts.length ? (
            <Chart
              pts={pts}
              unit='€ MRR'
              lab={dayLabel}
              full={dayLabel}
              zoom
              className='mx-2 mt-3 mb-2'
            />
          ) : (
            <EmptyState>No data for this window.</EmptyState>
          )}
        </Box>
      </div>
      <div className='mt-6'>
        <Box
          title='MRR movement'
          actions={<span className='text-[12.5px] text-subtle'>last {revenue.days} days</span>}
        >
          <Movement rows={movementRows(revenue.movement)} />
        </Box>
      </div>
      <div className='mt-6'>
        <Box title='Offers'>
          <DataTable
            columns={OFFER_COLUMNS(revenue.mrrMinor)}
            rows={revenue.offers}
            rowKey={(r) => r.tierCode}
          />
        </Box>
      </div>
      <div className='mt-6'>
        <Box title='Latest events'>
          {revenue.events.length ? (
            <ul className='m-0 list-none p-0'>
              {eventRows(revenue.events).map((e) => (
                <li
                  key={e.key}
                  className='flex items-center gap-3 border-b border-border px-4 py-3 text-[13.5px] last:border-b-0'
                >
                  <span className='min-w-0 flex-1'>
                    <span className='font-medium'>{e.customer}</span>{' '}
                    <span className='text-muted-foreground'>{e.text}</span>
                  </span>
                  <span className='text-[12.5px] whitespace-nowrap text-subtle'>
                    <span
                      className={e.tone === 'ok' ? 'text-ok' : e.tone === 'er' ? 'text-er' : ''}
                    >
                      {e.amount}
                    </span>{' '}
                    · {e.date}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>No event in this window.</EmptyState>
          )}
        </Box>
      </div>
    </>
  )
}

export function BillingPage({ days, onDays, revenue, state, exits }: Props) {
  return (
    <>
      <PageHeader
        title='Billing'
        description='Revenue, sales and subscriptions across the installation. Amounts are monthly recurring revenue unless stated.'
        actions={
          <Segmented
            value={String(days)}
            onValueChange={(v) => onDays(Number(v) as RevenueDays)}
            options={DAY_OPTIONS}
          />
        }
      />
      {state ??
        (revenue ? (
          isEmptyRevenue(revenue) ? (
            <EmptyState>No revenue yet. No paying subscription and no event.</EmptyState>
          ) : (
            <Figures revenue={revenue} />
          )
        ) : null)}
      {exits}
    </>
  )
}
