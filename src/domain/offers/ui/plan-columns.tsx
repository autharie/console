import { Icon } from '@/components/mockup/icons'
import { cn } from '@/lib/utils'

import { offerAvailability } from '../adapters/availability'
import { hostingLabel } from '../adapters/hosting'
import { LIMIT_LABELS, formatCount } from '../adapters/limits'
import { formatEuros } from '../adapters/price'
import { LIMIT_KEYS, type CatalogueOffer } from '../types'

type PlanColumnsProps = {
  offers: ReadonlyArray<CatalogueOffer>
  value: string
  users: number | null
  onValueChange: (code: string) => void
}

const SPAN = LIMIT_KEYS.length + 3

function Price({ offer }: { offer: CatalogueOffer }) {
  if (offer.priceIncludingTaxMinor === 0) {
    return (
      <>
        <b className='text-[26px]/8 font-medium'>Free</b>
        <span className='min-h-4 text-[12px] text-subtle'>per deployment</span>
      </>
    )
  }
  return (
    <>
      <span className='flex items-baseline gap-1'>
        <b className='text-[26px]/8 font-medium tabular-nums'>
          {formatEuros(offer.priceIncludingTaxMinor)}
        </b>
        <span className='text-[13px] text-muted-foreground'>TTC / month</span>
      </span>
      <span className='min-h-4 text-[12px] text-subtle'>per deployment</span>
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

export function PlanColumns({ offers, value, users, onValueChange }: PlanColumnsProps) {
  return (
    <div
      role='radiogroup'
      aria-label='Plan'
      style={{ gridTemplateColumns: `auto repeat(${offers.length}, minmax(0, 1fr))` }}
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
        <span className='flex items-center border-t border-border px-4 text-[12px] text-subtle'>
          Hosting
        </span>
        {LIMIT_KEYS.map((key) => (
          <span
            key={key}
            className='flex items-center border-t border-border px-4 text-[12px] text-subtle'
          >
            {LIMIT_LABELS[key]}
          </span>
        ))}
      </div>
      {offers.map((offer) => {
        const selected = offer.code === value
        const availability = offerAvailability(offer, users)
        const soldOut = !availability.selectable
        return (
          <button
            key={offer.code}
            type='button'
            role='radio'
            aria-checked={selected}
            disabled={soldOut}
            onClick={() => onValueChange(offer.code)}
            style={{ gridRow: `span ${SPAN}` }}
            className={cn(
              'relative grid cursor-pointer grid-rows-subgrid disabled:cursor-not-allowed disabled:opacity-50 border-0 border-l border-border bg-background p-0 text-left transition-colors outline-none',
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
              <b className='text-[15px] font-medium'>{offer.name}</b>
              {soldOut ? (
                <span className='text-[12px] text-subtle'>
                  {availability.selectable ? null : availability.label}
                </span>
              ) : (
                <Indicator selected={selected} />
              )}
            </span>
            <span className='grid content-start gap-0.5 border-t border-transparent px-4 pb-4'>
              <Price offer={offer} />
            </span>
            <span className='grid content-center gap-0.5 border-t border-border px-4 py-2.5'>
              <span className='text-[11.5px] text-subtle min-[721px]:hidden'>Hosting</span>
              <span className='text-[13.5px] text-foreground'>{hostingLabel(offer.profile)}</span>
            </span>
            {LIMIT_KEYS.map((key) => (
              <span
                key={key}
                className='grid content-center gap-0.5 border-t border-border px-4 py-2.5'
              >
                <span className='text-[11.5px] text-subtle min-[721px]:hidden'>
                  {LIMIT_LABELS[key]}
                </span>
                <span className='text-[13.5px] text-foreground'>
                  {formatCount(offer.limits[key])}
                </span>
              </span>
            ))}
          </button>
        )
      })}
    </div>
  )
}
