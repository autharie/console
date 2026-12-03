import { useEffect, useId, useRef, useState } from 'react'
import { fmt, short, type Pt } from '@/lib/seeded'
import { cn } from '@/lib/utils'

export function axisRange(pts: Pt[], zoom?: boolean): { lo: number; hi: number } {
  const mx = Math.max(...pts.map((p) => p.v), 1)
  const mag = 10 ** Math.floor(Math.log10(mx))
  const max = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => k >= mx) ?? mx
  if (!zoom) return { lo: 0, hi: max }
  const mn = Math.min(...pts.map((p) => p.v))
  const rg = Math.max(mx - mn, mx * 0.02)
  const m = 10 ** Math.floor(Math.log10(rg * 3)) / 2
  return {
    lo: Math.max(0, Math.floor((mn - rg * 0.8) / m) * m),
    hi: Math.ceil((mx + rg * 0.4) / m) * m,
  }
}

type ChartProps = {
  pts: Pt[]
  unit: string
  lab: (t: Date) => string
  full: (t: Date) => string
  h?: number
  zoom?: boolean
  className?: string
}

const L = 48
const RR = 12
const T = 10
const B = 26

export function Chart({ pts, unit, lab, full, h = 220, zoom, className }: ChartProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(0)
  const [hover, setHover] = useState<number | null>(null)
  const gid = useId()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    setW(el.clientWidth)
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const n = pts.length
  const { lo, hi } = axisRange(pts, zoom)
  const span = Math.max(1, n - 1)
  const range = hi - lo || 1
  const x = (i: number) => L + (i * (W - L - RR)) / span
  const y = (v: number) => T + (h - T - B) * (1 - (v - lo) / range)

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    const i = Math.round((e.clientX - b.left - L) / ((W - L - RR) / span))
    setHover(n === 0 ? null : Math.max(0, Math.min(n - 1, i)))
  }

  const every = Math.max(1, Math.round(n / (W < 560 ? 4 : 7)))
  const ticks: number[] = []
  for (let i = n - 1; i >= 0; i -= every) ticks.push(i)

  const hp = hover === null ? null : pts[hover]
  if (n === 0) return <div ref={ref} className={cn('relative', className)} style={{ height: h }} />

  const line = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join('L')

  return (
    <div
      ref={ref}
      className={cn('relative', className)}
      style={{ height: h }}
      onMouseMove={onMove}
      onMouseLeave={() => setHover(null)}
    >
      {W > 0 ? (
        <svg role='img' aria-label={unit} className='absolute inset-0 size-full text-brand'>
          <defs>
            <linearGradient id={`g${gid}`} x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0' stopColor='currentColor' stopOpacity='.18' />
              <stop offset='1' stopColor='currentColor' stopOpacity='0' />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((k) => {
            const v = lo + (range * k) / 4
            return (
              <g key={k}>
                <line x1={L} x2={W - RR} y1={y(v)} y2={y(v)} className='stroke-border' />
                <text
                  x={L - 8}
                  y={y(v) + 4}
                  textAnchor='end'
                  className='fill-subtle font-mono text-[11px]'
                >
                  {short(v)}
                </text>
              </g>
            )
          })}
          {ticks.map((i) => (
            <text
              key={i}
              x={x(i)}
              y={h - 6}
              textAnchor={i === n - 1 ? 'end' : 'middle'}
              className='fill-subtle font-mono text-[11px]'
            >
              {lab(pts[i].t)}
            </text>
          ))}
          <path d={`M${line}L${x(n - 1)},${y(lo)}L${x(0)},${y(lo)}Z`} fill={`url(#g${gid})`} />
          <path
            d={`M${line}`}
            fill='none'
            stroke='currentColor'
            strokeWidth='1.6'
            strokeLinejoin='round'
          />
          {hover !== null && hp ? (
            <g>
              <line
                x1={x(hover)}
                x2={x(hover)}
                y1={T}
                y2={h - B}
                strokeDasharray='3 3'
                className='stroke-border-strong'
              />
              <circle
                cx={x(hover)}
                cy={y(hp.v)}
                r='4'
                strokeWidth='2'
                className='fill-brand stroke-background'
              />
            </g>
          ) : null}
        </svg>
      ) : null}
      {hover !== null && hp ? (
        <div
          ref={(el) => {
            if (!el || hover === null) return
            const tw = el.offsetWidth || 150
            el.style.left = `${Math.min(W - tw - 4, Math.max(4, x(hover) - tw / 2))}px`
          }}
          className='pointer-events-none absolute z-[3] rounded-md border border-border bg-background px-2.5 py-1.5 text-12-5 leading-5 whitespace-nowrap shadow-md'
          style={{ top: Math.max(0, y(hp.v) - 58) }}
        >
          <span className='block font-mono text-[11px] text-subtle'>{full(hp.t)}</span>
          <b className='text-sm font-medium'>{fmt(hp.v)}</b> {unit}
        </div>
      ) : null}
    </div>
  )
}
