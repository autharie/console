import type { ReactNode } from 'react'

import { fmt } from '@/lib/seeded'
import { cn } from '@/lib/utils'
import type { Tier } from '@/domain/shared/types'

type PlanColumnsProps = {
  tiers: ReadonlyArray<Tier>
  value: string
  onValueChange: (name: string) => void
}

const ROWS: ReadonlyArray<{ label: string; value: (t: Tier) => ReactNode }> = [
  { label: 'Price', value: (t) => (t.basePrice ? `€${t.basePrice} / month` : 'Contact sales') },
  {
    label: 'Included users',
    value: (t) => (t.includedMau ? `${fmt(t.includedMau)} MAU` : 'Custom'),
  },
  {
    label: 'Extra users',
    value: (t) => (t.overagePerMau ? `€${t.overagePerMau} per MAU` : 'Custom'),
  },
  { label: 'Data plane', value: (t) => t.dataPlane },
  { label: 'Backups', value: (t) => t.backups },
]

const SPAN = ROWS.length + 1

export function PlanColumns({ tiers, value, onValueChange }: PlanColumnsProps) {
  return (
    <div
      role='radiogroup'
      aria-label='Plan'
      style={{ gridTemplateColumns: `repeat(${tiers.length}, minmax(0, 1fr))` }}
      className='grid gap-x-2 gap-y-2 max-[640px]:!grid-cols-1'
    >
      {tiers.map((tier) => {
        const selected = tier.name === value
        return (
          <button
            key={tier.name}
            type='button'
            role='radio'
            aria-checked={selected}
            onClick={() => onValueChange(tier.name)}
            style={{ gridRow: `span ${SPAN}` }}
            className={cn(
              'grid cursor-pointer grid-rows-subgrid gap-y-0 rounded-md border bg-background p-0 text-left transition-colors outline-none',
              'focus-visible:ring-2 focus-visible:ring-brand',
              selected
                ? 'border-brand bg-brand-container ring-1 ring-brand'
                : 'border-border hover:border-border-strong'
            )}
          >
            <span className='flex items-center justify-between gap-2 px-3 pt-3 pb-2'>
              <b className='text-[14px] font-medium'>{tier.name}</b>
            </span>
            {ROWS.map((row, i) => (
              <span
                key={row.label}
                className={cn(
                  'grid content-center gap-0.5 px-3 py-2',
                  i === 0 ? 'border-t-0' : 'border-t border-border'
                )}
              >
                <span className='text-[11.5px] text-subtle'>{row.label}</span>
                <span className='text-[13px] text-foreground'>{row.value(tier)}</span>
              </span>
            ))}
          </button>
        )
      })}
    </div>
  )
}
