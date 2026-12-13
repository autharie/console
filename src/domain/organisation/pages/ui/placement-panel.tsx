import { Field } from '@/components/mockup'
import { Input } from '@/components/ui/input'
import { OptionCards } from '@/domain/deployment/pages/ui/option-cards'
import type { CatalogueOffer } from '@/domain/offers/types'
import { PlanColumns } from '@/domain/offers/ui/plan-columns'
import { cn } from '@/lib/utils'

import {
  regionLabel,
  type Picks,
  type Placement,
  type ProviderChoice,
} from '../../adapters/placement'
import { ProviderLogo } from './provider-logo'

export type PlacementPanelProps = {
  offers: ReadonlyArray<CatalogueOffer>
  providers: ReadonlyArray<ProviderChoice>
  picks: Picks
  placement: Placement
  onPick: (patch: Partial<Picks>) => void
}

export function ProviderCards({
  providers,
  value,
  onChange,
}: {
  providers: ReadonlyArray<ProviderChoice>
  value: string | undefined
  onChange: (id: string) => void
}) {
  return (
    <Field label='Provider'>
      <div
        role='radiogroup'
        aria-label='Provider'
        className='grid grid-cols-3 gap-2 max-sm:grid-cols-1'
      >
        {providers.map((provider) => {
          const on = provider.id === value
          return (
            <button
              key={provider.id}
              type='button'
              role='radio'
              aria-checked={on}
              onClick={() => onChange(provider.id)}
              className={cn(
                'focus-ring flex cursor-pointer items-center gap-3 rounded-md border border-border bg-background p-3 text-left hover:border-border-strong',
                on && 'border-brand bg-brand-soft'
              )}
            >
              <ProviderLogo id={provider.id} className='size-6 shrink-0' />
              <b className='text-[13.5px] font-medium'>{provider.name}</b>
            </button>
          )
        })}
      </div>
    </Field>
  )
}

export function PlacementPanel({
  offers,
  providers,
  picks,
  placement,
  onPick,
}: PlacementPanelProps) {
  const { offer, users, usersValid, provider, regions, region } = placement
  return (
    <div className='grid gap-2'>
      {offers.length > 1 ? (
        <Field label='Offer'>
          <PlanColumns
            offers={offers}
            value={offer?.code ?? ''}
            users={users}
            onValueChange={(code) => onPick({ offer: code })}
          />
        </Field>
      ) : null}
      <Field
        label='Number of users'
        hint='Offers that cannot hold this many users are greyed out. Leave empty if you do not know yet.'
        error={usersValid ? undefined : 'Enter a whole number greater than zero'}
      >
        <Input
          inputMode='numeric'
          aria-label='Number of users'
          aria-invalid={usersValid ? undefined : true}
          value={picks.users}
          placeholder='5000'
          onChange={(e) => onPick({ users: e.target.value.replace(/[^\d]/g, '') })}
        />
      </Field>
      <ProviderCards
        providers={providers}
        value={provider}
        onChange={(id) => onPick({ provider: id })}
      />
      <OptionCards
        label='Region'
        hint={
          provider && regions.length === 0
            ? 'This offer has no region with this provider.'
            : undefined
        }
        value={region ?? ''}
        options={regions.map((location) => ({
          value: location.region,
          title: regionLabel(location.region),
          detail: location.in_stock ? undefined : 'Out of stock',
          disabled: !location.in_stock,
        }))}
        onChange={(value) => onPick({ region: value })}
      />
    </div>
  )
}
