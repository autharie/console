import type { ReactNode } from 'react'

import {
  Box,
  Chart,
  DataTable,
  EmptyState,
  PageHeader,
  Tag,
  type Column,
} from '@/components/mockup'
import { Segmented } from '@/components/ui/segmented'
import type { ExitReason, OfferKey } from '../../types'
import { PAID_OFFERS } from '../../data/billing'
import { eur } from '../../metrics'
import type { BillingView, MovementRow } from '../../billing-view'
import { cn } from '@/lib/utils'
import { Dot, GraphTile, GraphTiles, Legend, Ring, Sparkline } from './graphics'
import { MetricTabs } from './metric-tabs'

type Props = {
  range: ReactNode
  view: BillingView
  offer: OfferKey | undefined
  onOffer: (offer: OfferKey | undefined) => void
  metric: string
  onMetric: (key: string) => void
  exits: ExitReason[]
}

type OfferRow = BillingView['offerRows'][number]

const OFFER_OPTIONS = [
  { value: 'all', label: 'All offers' },
  ...PAID_OFFERS.map((o) => ({ value: o.key, label: o.name })),
]

function Tiles({ view }: { view: BillingView }) {
  const t = view.tiles
  const maxPrice = Math.max(...t.perOffer.map((o) => o.price), 1)
  return (
    <GraphTiles>
      <GraphTile label='MRR'>
        <div className='mt-1 flex items-center gap-2.5'>
          <b className='text-xl/7 font-medium tabular-nums'>{eur(t.mrr)}</b>
          <span className='rounded-sm bg-ok-soft px-1.5 text-[12.5px]/5 text-subtle'>
            {t.growth >= 0 ? '+' : ''}
            {t.growth}%
          </span>
        </div>
        <span className='text-[12.5px] text-subtle'>over the selected range</span>
        <Sparkline pts={t.pts} />
      </GraphTile>
      <GraphTile label='ARR'>
        <b className='mt-1 block text-xl/7 font-medium tabular-nums'>{eur(t.arr)}</b>
        <span className='text-[12.5px] text-subtle'>
          {Math.round(t.targetPercent)}% of the {eur(t.target)} target
        </span>
        <div className='relative mt-3 mb-1 h-2.5 rounded-[5px] bg-secondary'>
          <i
            className='absolute inset-y-0 left-0 block rounded-l-[5px] bg-brand'
            style={{ width: `${Math.min(100, t.targetPercent).toFixed(1)}%` }}
          />
        </div>
        <Legend className='mt-1.5' items={[{ label: 'annualised today', swatch: 'bg-brand' }]} />
        <span className='mt-auto text-[12.5px] text-muted-foreground'>
          At the current growth: {eur(t.projected)} in 12 months
        </span>
      </GraphTile>
      <GraphTile label='ARPA'>
        <b className='mt-1 block text-xl/7 font-medium tabular-nums'>{eur(t.arpa)}</b>
        <span className='text-[12.5px] text-subtle'>per paying customer</span>
        <div className='mt-auto grid gap-2 p-4'>
          {t.perOffer.map((o) => (
            <div key={o.name}>
              <div className='flex gap-2'>
                <span className='flex-1 text-[12.5px] text-muted-foreground'>{o.name}</span>
                <span className='text-[12.5px] text-muted-foreground'>{eur(o.price)}</span>
              </div>
              <div className='h-1 overflow-hidden rounded-xs bg-secondary'>
                <i
                  className={cn('block h-full', o.swatch)}
                  style={{ width: `${Math.max(3, (o.price / maxPrice) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </GraphTile>
      <GraphTile label='Net revenue retention'>
        <div className='mt-1.5 flex items-center gap-3.5'>
          <Ring a={97} b={7} text='104%' />
          <div className='text-[12.5px]/5'>
            <div>
              <Dot className='bg-brand' />
              Retained <span className='font-medium text-subtle'>97%</span>
            </div>
            <div>
              <Dot className='bg-brand/40' />
              Expansion <span className='font-medium text-subtle'>+7%</span>
            </div>
          </div>
        </div>
        <span className='mt-auto text-[12.5px] text-subtle'>last 90 days</span>
      </GraphTile>
    </GraphTiles>
  )
}

function Stack({ view, offer }: { view: BillingView; offer: OfferKey | undefined }) {
  const n = view.stack.columns.length
  return (
    <>
      <div className='flex h-[200px] items-end gap-[3px] px-4'>
        {view.stack.columns.map((c, i) => (
          <div
            key={i}
            className='group relative flex h-full min-w-0 flex-1 flex-col justify-end gap-px hover:bg-surface'
          >
            {c.heights.map((h) => (
              <i
                key={h.offer}
                className={cn('block', h.swatch, offer && offer !== h.offer && 'opacity-[.22]')}
                style={{ height: `${h.height}%` }}
              />
            ))}
            <span
              className={cn(
                'pointer-events-none absolute bottom-[calc(100%+6px)] z-[5] hidden rounded-sm bg-foreground px-2 py-1 text-xs/4 whitespace-nowrap text-background group-hover:block',
                i < 3 ? 'left-0' : i > n - 4 ? 'right-0' : 'left-1/2 -translate-x-1/2'
              )}
            >
              {c.tip}
            </span>
          </div>
        ))}
      </div>
      <Legend
        className='gap-4 px-4 pt-0 pb-3.5'
        items={PAID_OFFERS.map((o) => ({ label: o.name, swatch: o.swatch }))}
      />
    </>
  )
}

function Movement({ rows }: { rows: MovementRow[] }) {
  const mx = Math.max(...rows.map((r) => r.value), 1)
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
                style={{ width: `${Math.max(2, (r.value / mx) * 100)}%` }}
              />
            </div>
            <b
              className={cn(
                'text-right font-medium tabular-nums',
                r.sign < 0 ? 'text-er' : 'text-ok'
              )}
            >
              {r.sign < 0 ? '−' : '+'}
              {eur(r.value)}
            </b>
          </div>
        </div>
      ))}
    </div>
  )
}

function OfferTable({
  rows,
  offer,
  onOffer,
}: {
  rows: OfferRow[]
  offer: OfferKey | undefined
  onOffer: (offer: OfferKey | undefined) => void
}) {
  const columns: Column<OfferRow>[] = [
    {
      key: 'offer',
      header: 'Offer',
      cell: (r) => (
        <>
          <Dot className={r.offer.swatch} />
          <span className='font-medium'>{r.offer.name}</span>
          {offer === r.offer.key ? (
            <>
              {' '}
              <Tag>Filtered</Tag>
            </>
          ) : null}
        </>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      align: 'right',
      cell: (r) =>
        r.offer.key === 'sandbox'
          ? 'Free'
          : r.offer.key === 'enterprise'
            ? 'Custom'
            : `€${r.offer.price}`,
    },
    {
      key: 'customers',
      header: 'Customers',
      align: 'right',
      cell: (r) => r.offer.customers.toLocaleString('en-US'),
    },
    { key: 'mrr', header: 'MRR', align: 'right', cell: (r) => eur(r.mrr) },
    {
      key: 'share',
      header: 'Share',
      cell: (r) => (
        <>
          <span className='mr-2 inline-block h-1.5 w-[100px] overflow-hidden rounded-[3px] bg-muted align-middle'>
            <i className={cn('block h-full', r.offer.swatch)} style={{ width: `${r.share}%` }} />
          </span>
          <span className='text-[12.5px] text-subtle'>{Math.round(r.share)}%</span>
        </>
      ),
    },
    {
      key: 'change',
      header: 'Change',
      align: 'right',
      cell: (r) =>
        r.offer.growth ? (
          <span className='text-ok'>↗ {r.change}%</span>
        ) : (
          <span className='text-subtle'>–</span>
        ),
    },
  ]
  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(r) => r.offer.key}
      onRowClick={(r) =>
        r.offer.key !== 'sandbox' && onOffer(offer === r.offer.key ? undefined : r.offer.key)
      }
    />
  )
}

function Exits({ exits }: { exits: ExitReason[] }) {
  const sorted = [...exits].sort((a, b) => b.count - a.count)
  const total = sorted.reduce((acc, x) => acc + x.count, 0)
  const mx = Math.max(...sorted.map((x) => x.count), 1)
  return (
    <div className='flex flex-col gap-3.5 p-4'>
      {sorted.map((x) => (
        <div
          key={x.reason}
          className='grid grid-cols-[200px_1fr_90px] items-center gap-3 text-[13px] max-sm:grid-cols-[1fr_80px]'
        >
          <span>{x.reason}</span>
          <div className='h-1 overflow-hidden rounded-xs bg-secondary max-sm:hidden'>
            <i
              className='block h-full rounded-[3px] bg-brand'
              style={{ width: `${(x.count / mx) * 100}%` }}
            />
          </div>
          <b className='text-right font-medium tabular-nums'>
            {x.count}{' '}
            <span className='font-normal text-subtle'>{Math.round((x.count / total) * 100)}%</span>
          </b>
        </div>
      ))}
    </div>
  )
}

export function BillingPage({ range, view, offer, onOffer, metric, onMetric, exits }: Props) {
  return (
    <>
      <PageHeader
        title='Billing'
        description='Revenue, sales and subscriptions across the installation. Amounts are monthly recurring revenue unless stated.'
        actions={range}
      />
      <div className='mb-3 flex flex-wrap items-center gap-2'>
        <span className='text-[13px] text-muted-foreground'>Offer</span>
        <Segmented
          value={offer ?? 'all'}
          onValueChange={(v) => onOffer(v === 'all' ? undefined : (v as OfferKey))}
          options={OFFER_OPTIONS}
        />
      </div>
      <Tiles view={view} />
      <div className='mt-6'>
        <Box title='Evolution'>
          <MetricTabs items={view.tabs} active={metric} onSelect={onMetric} />
          <Chart
            pts={view.chart.pts}
            unit={view.chart.unit}
            lab={view.chart.lab}
            full={view.chart.full}
            zoom={view.chart.zoom}
            className='mx-2 mt-3 mb-2'
          />
        </Box>
      </div>
      <div className='mt-6 grid grid-cols-[minmax(0,1fr)_360px] gap-6 max-[1100px]:grid-cols-1'>
        <Box title='New sales by offer'>
          <div className='pt-2'>
            <Stack view={view} offer={offer} />
          </div>
        </Box>
        <Box
          title='MRR movement'
          actions={<span className='text-[12.5px] text-subtle'>in this range</span>}
        >
          <Movement rows={view.movement} />
        </Box>
      </div>
      <div className='mt-6'>
        <Box title='Offers'>
          <OfferTable rows={view.offerRows} offer={offer} onOffer={onOffer} />
        </Box>
      </div>
      <div className='mt-6'>
        <Box
          title='Why deployments are deleted'
          actions={<span className='text-[12.5px] text-subtle'>answers to the exit form</span>}
        >
          <Exits exits={exits} />
        </Box>
      </div>
      <div className='mt-6'>
        <Box title='Latest sales events'>
          {view.events.length ? (
            <ul className='m-0 list-none p-0'>
              {view.events.map((e) => (
                <li
                  key={e.id}
                  className='flex items-center gap-3 border-b border-border px-4 py-3 text-[13.5px] last:border-b-0'
                >
                  <span className='min-w-0 flex-1'>
                    <span className='font-medium'>{e.customer}</span>{' '}
                    <span className='text-muted-foreground'>{e.text}</span>
                  </span>
                  <span className='text-[12.5px] whitespace-nowrap text-subtle'>
                    <span
                      className={
                        e.amount.startsWith('+')
                          ? 'text-ok'
                          : e.amount.startsWith('−')
                            ? 'text-er'
                            : ''
                      }
                    >
                      {e.amount}
                    </span>{' '}
                    · {e.date}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>No event for this offer.</EmptyState>
          )}
        </Box>
      </div>
    </>
  )
}
