import type { ReactNode } from 'react'

import { fmt } from '@/lib/seeded'
import { cn } from '@/lib/utils'

import { estimateCost } from '../../adapters/funnel'
import type { Tier } from '@/domain/shared/types'

type PlanColumnsProps = {
  tiers: ReadonlyArray<Tier>
  mau: number
  value: string
  onValueChange: (name: string) => void
}

const priceOf = (t: Tier, mau: number): ReactNode => {
  const estimate = estimateCost(t, mau)
  if (estimate.custom) return 'Contact sales'
  return (
    <>
      <b className='font-medium tabular-nums'>€{fmt(Math.round(estimate.total))} / month</b>
      {estimate.extraMau ? (
        <span className='block text-[12px] text-subtle'>
          €{t.basePrice} + €{fmt(Math.round(estimate.extraCost))} extra users
        </span>
      ) : null}
    </>
  )
}

const ROWS: ReadonlyArray<{ label: string; value: (t: Tier, mau: number) => ReactNode }> = [
  { label: 'Price', value: priceOf },
  {
    label: 'Included users',
    value: (t) => (t.includedMau ? `${fmt(t.includedMau)} MAU` : 'Custom'),
  },
  {
    label: 'Extra users',
    value: (t) => (t.overagePerMau ? `€${t.overagePerMau} per MAU` : 'Custom'),
  },
  { label: 'SLA', value: (t) => t.sla },
  { label: 'Data plane', value: (t) => t.dataPlane },
  { label: 'Backups', value: (t) => t.backups },
]

const SPAN = ROWS.length + 1

export function PlanColumns({ tiers, mau, value, onValueChange }: PlanColumnsProps) {
  return (
    <div
      role='radiogroup'
      aria-label='Plan'
      style={{ gridTemplateColumns: `repeat(${tiers.length}, minmax(0, 1fr))` }}
      className='grid overflow-hidden rounded-md border border-border bg-background max-[640px]:!grid-cols-1'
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
              'relative grid cursor-pointer grid-rows-subgrid gap-y-0 border-0 bg-background p-0 text-left transition-colors outline-none',
              'not-first:border-l not-first:border-border max-[640px]:not-first:border-t max-[640px]:not-first:border-l-0',
              'focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset',
              selected ? 'bg-brand-container ring-2 ring-brand ring-inset' : 'hover:bg-surface'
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
                <span className='text-[13px] text-foreground'>{row.value(tier, mau)}</span>
              </span>
            ))}
          </button>
        )
      })}
    </div>
  )
}
