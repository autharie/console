import type { ReactNode } from 'react'

import { Icon } from '@/components/mockup/icons'
import { fmt } from '@/lib/seeded'
import { cn } from '@/lib/utils'
import type { Tier } from '@/domain/shared/types'

import { estimateCost } from '../../adapters/funnel'

type PlanColumnsProps = {
  tiers: ReadonlyArray<Tier>
  mau: number
  value: string
  onValueChange: (name: string) => void
}

type Row = { label: string; value: (t: Tier) => ReactNode }

const FEATURES: ReadonlyArray<Row> = [
  {
    label: 'Included users',
    value: (t) => (
      <b className='font-medium'>{t.includedMau ? `${fmt(t.includedMau)} MAU` : 'Custom'}</b>
    ),
  },
  {
    label: 'Extra users',
    value: (t) => (t.overagePerMau ? `€${t.overagePerMau} per MAU` : 'Custom'),
  },
  { label: 'SLA', value: (t) => t.sla },
  { label: 'Data plane', value: (t) => t.dataPlane },
  { label: 'Backups', value: (t) => t.backups },
]

const SPAN = FEATURES.length + 2

function Price({ tier, mau }: { tier: Tier; mau: number }) {
  const estimate = estimateCost(tier, mau)
  if (estimate.custom) return <span className='text-lg font-medium'>Contact sales</span>
  return (
    <>
      <span className='flex items-baseline gap-1'>
        <b className='text-[26px]/8 font-medium tabular-nums'>€{fmt(Math.round(estimate.total))}</b>
        <span className='text-[13px] text-muted-foreground'>/ month</span>
      </span>
      <span className='min-h-4 text-[12px] text-subtle'>
        {estimate.extraMau
          ? `€${tier.basePrice} + €${fmt(Math.round(estimate.extraCost))} extra users`
          : 'Within the included users'}
      </span>
    </>
  )
}

function Indicator({ selected }: { selected: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-5 place-items-center rounded-full border transition-colors',
        selected ? 'border-brand bg-brand text-on-brand' : 'border-border-strong bg-background'
      )}
    >
      {selected ? <Icon name='check' className='size-3' /> : null}
    </span>
  )
}

export function PlanColumns({ tiers, mau, value, onValueChange }: PlanColumnsProps) {
  return (
    <div
      role='radiogroup'
      aria-label='Plan'
      style={{ gridTemplateColumns: `auto repeat(${tiers.length}, minmax(0, 1fr))` }}
      className='grid overflow-hidden rounded-lg border border-border bg-background max-[720px]:!grid-cols-1'
    >
      <div
        aria-hidden
        style={{ gridRow: `span ${SPAN}` }}
        className='grid grid-rows-subgrid bg-surface max-[720px]:hidden'
      >
        <span />
        <span className='flex items-center border-t border-border px-4 text-[12px] text-subtle'>
          Monthly price
        </span>
        {FEATURES.map((row) => (
          <span
            key={row.label}
            className='flex items-center border-t border-border px-4 text-[12px] text-subtle'
          >
            {row.label}
          </span>
        ))}
      </div>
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
              'relative grid cursor-pointer grid-rows-subgrid border-0 border-l border-border bg-background p-0 text-left transition-colors outline-none',
              'max-[720px]:border-t max-[720px]:border-l-0',
              'focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset',
              selected ? 'bg-brand-soft' : 'hover:bg-surface'
            )}
          >
            <span
              aria-hidden
              className={cn(
                'absolute inset-x-0 top-0 h-[3px] transition-colors',
                selected ? 'bg-brand' : 'bg-transparent'
              )}
            />
            <span className='flex items-center justify-between gap-2 px-4 pt-4 pb-1'>
              <b className='text-[15px] font-medium'>{tier.name}</b>
              <Indicator selected={selected} />
            </span>
            <span className='grid content-start gap-0.5 border-t border-transparent px-4 pb-4'>
              <Price tier={tier} mau={mau} />
            </span>
            {FEATURES.map((row) => (
              <span
                key={row.label}
                className='grid content-center gap-0.5 border-t border-border px-4 py-2.5'
              >
                <span className='text-[11.5px] text-subtle min-[721px]:hidden'>{row.label}</span>
                <span className='text-[13.5px] text-foreground'>{row.value(tier)}</span>
              </span>
            ))}
          </button>
        )
      })}
    </div>
  )
}
