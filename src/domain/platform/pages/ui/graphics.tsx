import { useId, type ReactNode } from 'react'

import { fD, fmt, type Pt } from '@/lib/seeded'
import { cn } from '@/lib/utils'

const tipClass =
  'pointer-events-none absolute z-[5] hidden rounded-sm bg-foreground px-2 py-1 text-xs/4 whitespace-nowrap text-background group-hover:block'

const tipSide = (i: number, n: number, first: number, last: number) =>
  i < first ? 'left-0' : i > n - last - 1 ? 'right-0' : 'left-1/2 -translate-x-1/2'

const W = 300
const H = 64

export function Sparkline({ pts }: { pts: Pt[] }) {
  const gid = useId()
  const vs = pts.map((p) => p.v)
  const mx = Math.max(...vs)
  const mn = Math.min(...vs) * 0.85
  const x = (i: number) => (i * W) / (pts.length - 1)
  const y = (v: number) => H - 8 - ((v - mn) / (mx - mn || 1)) * (H - 18)
  const path = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join('L')
  return (
    <div className='relative -mx-4 mt-auto h-[70px] text-brand'>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio='none'
        aria-hidden='true'
        className='absolute inset-0 size-full'
      >
        <defs>
          <linearGradient id={gid} x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0' stopColor='currentColor' stopOpacity='.3' />
            <stop offset='1' stopColor='currentColor' stopOpacity='0' />
          </linearGradient>
        </defs>
        <path d={`M${path}L${W},${H}L0,${H}Z`} fill={`url(#${gid})`} />
        <path
          d={`M${path}`}
          fill='none'
          stroke='currentColor'
          strokeWidth='1.6'
          vectorEffect='non-scaling-stroke'
          strokeLinejoin='round'
        />
      </svg>
      <div className='absolute inset-0 flex'>
        {pts.map((p, i) => (
          <i key={i} className='group relative flex-1 hover:bg-brand/15'>
            <span className={cn(tipClass, 'top-1', tipSide(i, pts.length, 3, 3))}>
              {fD(p.t)} · {fmt(p.v)}
            </span>
          </i>
        ))}
      </div>
    </div>
  )
}

export type BarItem = { value: number; tip: string }

export function BarStrip({ items, highlight }: { items: BarItem[]; highlight: number }) {
  const mx = Math.max(...items.map((b) => b.value), 1)
  return (
    <div className='mt-auto flex h-16 items-end gap-[3px]'>
      {items.map((b, i) => (
        <i
          key={i}
          style={{ height: `${Math.max(7, (b.value / mx) * 100)}%` }}
          className={cn(
            'group relative min-h-1 flex-1 rounded-t-[2px] transition-colors duration-100 hover:bg-brand',
            i === highlight ? 'bg-brand' : 'bg-brand-container'
          )}
        >
          <span className={cn(tipClass, 'bottom-[calc(100%+6px)]', tipSide(i, items.length, 2, 2))}>
            {b.tip}
          </span>
        </i>
      ))}
    </div>
  )
}

const RADIUS = 30
const CIRC = 2 * Math.PI * RADIUS

export function Ring({ a, b, text }: { a: number; b: number; text: string }) {
  const circle = (className: string, dash: number, offset = 0) => (
    <circle
      cx='40'
      cy='40'
      r={RADIUS}
      fill='none'
      strokeWidth='9'
      className={className}
      strokeDasharray={`${dash.toFixed(1)} ${CIRC.toFixed(1)}`}
      strokeDashoffset={offset ? offset.toFixed(1) : undefined}
      transform='rotate(-90 40 40)'
    />
  )
  return (
    <svg viewBox='0 0 80 80' width='88' height='88' role='img' aria-label={text}>
      <circle cx='40' cy='40' r={RADIUS} fill='none' strokeWidth='9' className='stroke-secondary' />
      {circle('stroke-brand', (CIRC * a) / 100)}
      {circle('stroke-brand/40', (CIRC * b) / 100, (-CIRC * a) / 100)}
      <text x='40' y='45.5' textAnchor='middle' className='fill-foreground text-base font-medium'>
        {text}
      </text>
    </svg>
  )
}

export function GraphTile({
  label,
  children,
  className,
}: {
  label: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex min-h-[196px] min-w-0 flex-col border-r border-border px-4 pt-4 pb-3 last:border-r-0 max-lg:nth-2:border-r-0 max-lg:nth-[-n+2]:border-b',
        className
      )}
    >
      <small className='block text-[13px] text-muted-foreground'>{label}</small>
      {children}
    </div>
  )
}

export function GraphTiles({ children }: { children: ReactNode }) {
  return (
    <div className='grid grid-cols-4 overflow-hidden rounded-lg border border-border max-lg:grid-cols-2'>
      {children}
    </div>
  )
}

export function Legend({
  items,
  className,
}: {
  items: { label: ReactNode; swatch: string }[]
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-wrap gap-x-3 gap-y-1 text-[12.5px] text-muted-foreground',
        className
      )}
    >
      {items.map((item, i) => (
        <span key={i} className='inline-flex items-center gap-1.5'>
          <i className={cn('size-2 flex-none rounded-[2px]', item.swatch)} />
          {item.label}
        </span>
      ))}
    </div>
  )
}

export function Dot({ className }: { className: string }) {
  return <i className={cn('mr-2 inline-block size-[9px] rounded-full', className)} />
}
