import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type StatTone = 'ok' | 'wa' | 'er'

type StatProps = { label: ReactNode; value: ReactNode; sub?: ReactNode; tone?: StatTone }

const SUB_TONE: Record<StatTone, string> = { ok: 'text-ok', wa: 'text-wa', er: 'text-er' }

export function Stat({ label, value, sub, tone }: StatProps) {
  return (
    <div className='border-r border-border p-4 last:border-r-0 max-lg:nth-2:border-r-0 max-lg:nth-[-n+2]:border-b'>
      <small className='block text-[13px] text-muted-foreground first-letter:uppercase'>
        {label}
      </small>
      <b className='mt-1 block text-xl/7 font-medium tabular-nums'>{value}</b>
      <span className={cn('text-[12.5px] text-subtle', tone && SUB_TONE[tone])}>{sub}</span>
    </div>
  )
}

export function Stats({ items }: { items: StatProps[] }) {
  return (
    <div className='grid grid-cols-4 rounded-lg border border-border max-lg:grid-cols-2'>
      {items.map((s, i) => (
        <Stat key={i} {...s} />
      ))}
    </div>
  )
}
