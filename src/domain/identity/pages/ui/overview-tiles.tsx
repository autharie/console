import type { ReactNode } from 'react'

import { fD, fH, fmt, type Pt } from '@/lib/seeded'
import { cn } from '@/lib/utils'

const SPARK_W = 300
const SPARK_H = 64

const TIP =
  'pointer-events-none absolute z-[5] hidden rounded-sm bg-foreground px-2 py-[5px] text-xs/4 whitespace-nowrap text-background group-hover:block'

function Tile({ label, children, flush }: { label: string; children: ReactNode; flush?: boolean }) {
  return (
    <div
      className={cn(
        'flex min-h-[196px] min-w-0 flex-col border-r border-border px-4 pt-4 pb-3 last:border-r-0 max-lg:nth-2:border-r-0 max-lg:nth-[-n+2]:border-b',
        flush && 'pb-0'
      )}
    >
      <small className='block text-[13px] text-muted-foreground first-letter:uppercase'>
        {label}
      </small>
      {children}
    </div>
  )
}

function Delta({ children, warn }: { children: ReactNode; warn?: boolean }) {
  return (
    <span
      className={cn(
        'rounded-sm px-1.5 text-[12.5px]/5',
        warn ? 'bg-wa-soft text-wa' : 'bg-ok-soft text-ok'
      )}
    >
      {children}
    </span>
  )
}

function Caption({ children }: { children: ReactNode }) {
  return <span className='text-[12.5px] text-subtle'>{children}</span>
}

function BigRow({ value, delta, warn }: { value: ReactNode; delta: ReactNode; warn?: boolean }) {
  return (
    <div className='mt-1 flex items-center gap-2.5'>
      <b className='block text-xl/7 font-medium tabular-nums'>{value}</b>
      <Delta warn={warn}>{delta}</Delta>
    </div>
  )
}

function Spark({ pts }: { pts: Pt[] }) {
  const vs = pts.map((p) => p.v)
  const mx = Math.max(...vs)
  const mn = Math.min(...vs) * 0.85
  const x = (i: number) => (i * SPARK_W) / (pts.length - 1)
  const y = (v: number) => SPARK_H - 8 - ((v - mn) / (mx - mn || 1)) * (SPARK_H - 18)
  const line = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join('L')
  return (
    <div className='relative mt-auto -mx-4 h-[70px]'>
      <svg
        viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
        preserveAspectRatio='none'
        aria-hidden='true'
        className='absolute inset-0 size-full text-brand'
      >
        <defs>
          <linearGradient id='spark-fill' x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0' stopColor='currentColor' stopOpacity='.3' />
            <stop offset='1' stopColor='currentColor' stopOpacity='0' />
          </linearGradient>
        </defs>
        <path d={`M${line}L${SPARK_W},${SPARK_H}L0,${SPARK_H}Z`} fill='url(#spark-fill)' />
        <path
          d={`M${line}`}
          fill='none'
          stroke='currentColor'
          strokeWidth='1.6'
          vectorEffect='non-scaling-stroke'
          strokeLinejoin='round'
        />
      </svg>
      <div className='absolute inset-0 flex'>
        {pts.map((p, i) => (
          <i key={i} className='group relative flex-1 not-italic hover:bg-brand/15'>
            <span
              className={cn(
                TIP,
                'top-1',
                i < 3 ? 'left-0' : i > pts.length - 4 ? 'right-0' : 'left-1/2 -translate-x-1/2'
              )}
            >
              {`${fD(p.t)} · ${fmt(p.v)}`}
            </span>
          </i>
        ))}
      </div>
    </div>
  )
}

type Bar = { value: number; tip: string }

function Bars({ items, highlight, warn }: { items: Bar[]; highlight: number; warn?: boolean }) {
  const mx = Math.max(...items.map((b) => b.value), 1)
  return (
    <div className='mt-auto flex h-16 items-end gap-[3px]'>
      {items.map((b, i) => (
        <i
          key={i}
          style={{ height: `${Math.max(7, (b.value / mx) * 100)}%` }}
          className={cn(
            'group relative min-h-1 flex-1 rounded-t-xs transition-colors duration-100',
            warn
              ? i === highlight
                ? 'bg-wa'
                : 'bg-wa-soft hover:bg-wa'
              : i === highlight
                ? 'bg-brand'
                : 'bg-brand-container hover:bg-brand'
          )}
        >
          <span
            className={cn(
              TIP,
              'bottom-[calc(100%+6px)]',
              i < 2 ? 'left-0' : i > items.length - 3 ? 'right-0' : 'left-1/2 -translate-x-1/2'
            )}
          >
            {b.tip}
          </span>
        </i>
      ))}
    </div>
  )
}

function Axis({ from, to }: { from: string; to: string }) {
  return (
    <div className='mt-1.5 flex justify-between font-mono text-[11px] text-subtle'>
      <span>{from}</span>
      <span>{to}</span>
    </div>
  )
}

const RING = 2 * Math.PI * 30

function Ring({ first, second, text }: { first: number; second: number; text: string }) {
  return (
    <svg viewBox='0 0 80 80' width='88' height='88' role='img' aria-label={text}>
      <circle cx='40' cy='40' r='30' fill='none' strokeWidth='9' className='stroke-secondary' />
      <circle
        cx='40'
        cy='40'
        r='30'
        fill='none'
        strokeWidth='9'
        className='stroke-brand'
        strokeDasharray={`${((RING * first) / 100).toFixed(1)} ${RING.toFixed(1)}`}
        transform='rotate(-90 40 40)'
      />
      <circle
        cx='40'
        cy='40'
        r='30'
        fill='none'
        strokeWidth='9'
        className='stroke-brand/40'
        strokeDasharray={`${((RING * second) / 100).toFixed(1)} ${RING.toFixed(1)}`}
        strokeDashoffset={((-RING * first) / 100).toFixed(1)}
        transform='rotate(-90 40 40)'
      />
      <text x='40' y='45.5' textAnchor='middle' className='fill-foreground text-base font-medium'>
        {text}
      </text>
    </svg>
  )
}

function Legend({ items }: { items: Array<{ swatch: string; label: string; value: string }> }) {
  return (
    <ul className='m-0 grid flex-1 list-none gap-1.5 p-0 text-[12.5px]'>
      {items.map((item) => (
        <li key={item.label} className='flex items-center gap-2 text-muted-foreground'>
          <i className={cn('size-2 flex-none rounded-xs', item.swatch)} />
          {item.label}
          <b className='ml-auto text-[12.5px]/[18px] font-medium text-foreground'>{item.value}</b>
        </li>
      ))}
    </ul>
  )
}

export type OverviewTilesProps = {
  realmName: string
  mau: number
  mauSeries: Pt[]
  hourly: Pt[]
  peak: Pt
  peakIndex: number
  locked: number[]
  lockedDay: (index: number) => Date
}

export function OverviewTiles({
  realmName,
  mau,
  mauSeries,
  hourly,
  peak,
  peakIndex,
  locked,
  lockedDay,
}: OverviewTilesProps) {
  const lockedPeak = Math.max(...locked)
  const lockedPeakIndex = locked.indexOf(lockedPeak)
  return (
    <div className='grid grid-cols-4 overflow-hidden rounded-lg border border-border max-lg:grid-cols-2'>
      <Tile label='Monthly active users' flush>
        <BigRow value={fmt(mau)} delta='↗ 8.2%' />
        <Caption>realm {realmName} · last 30 days</Caption>
        <Spark pts={mauSeries} />
      </Tile>
      <Tile label='Sign-ins (24 h)'>
        <BigRow value='4,804' delta='↗ 3.0%' />
        <Caption>{`peak ${fH(peak.t)}, ${fmt(peak.v)} per hour`}</Caption>
        <Bars
          items={hourly.map((p) => ({
            value: p.v,
            tip: `${fH(p.t)} · ${fmt(p.v)} sign-ins`,
          }))}
          highlight={peakIndex}
        />
        <Axis from='24 h ago' to='now' />
      </Tile>
      <Tile label='MFA adoption'>
        <div className='my-2 mb-1 flex items-center gap-3.5'>
          <Ring first={24} second={14} text='38%' />
          <Legend
            items={[
              { swatch: 'bg-brand', label: 'Passkey', value: '24%' },
              { swatch: 'bg-brand/40', label: 'Authenticator', value: '14%' },
              { swatch: 'bg-track', label: 'No second factor', value: '62%' },
            ]}
          />
        </div>
        <span className='text-[12.5px] text-ok'>+4 pts this month</span>
      </Tile>
      <Tile label='Locked accounts'>
        <BigRow value='7' delta='last 24 h' warn />
        <Caption>{`${lockedPeak} at the peak, ${fD(lockedDay(lockedPeakIndex))}`}</Caption>
        <Bars
          items={locked.map((v, i) => ({ value: v, tip: `${fD(lockedDay(i))} · ${v} locked` }))}
          highlight={locked.length - 1}
          warn
        />
        <Axis from='14 days ago' to='today' />
      </Tile>
    </div>
  )
}
