import type { ReactNode } from 'react'
import { fmt } from '@/lib/seeded'
import { cn } from '@/lib/utils'

export type MeterItem = { label: ReactNode; value: number; max: number; text?: ReactNode }

export function Meters({ items }: { items: MeterItem[] }) {
  return (
    <div className='grid gap-4 p-4'>
      {items.map((q, i) => {
        const p = q.max ? q.value / q.max : 0
        return (
          <div key={i}>
            <div className='mb-1.5 flex justify-between gap-3 text-[13.5px]'>
              <span>{q.label}</span>
              <span className='text-muted-foreground tabular-nums'>
                {q.text ?? `${fmt(q.value)} / ${fmt(q.max)}`}
              </span>
            </div>
            <div className='h-1 overflow-hidden rounded-xs bg-secondary'>
              <i
                className={cn(
                  'block h-full bg-brand',
                  p > 0.85 ? 'bg-er' : p > 0.6 && 'bg-wa'
                )}
                style={{ width: `${Math.min(100, p * 100)}%` }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}
