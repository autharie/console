import { cn } from '@/lib/utils'

import { LIMIT_LABELS, formatCount } from '../adapters/limits'
import { UNIT_LABEL, formatEuros } from '../adapters/price'
import { LIMIT_KEYS, type CatalogueOffer } from '../types'

type Props = {
  offers: ReadonlyArray<CatalogueOffer>
  selected: string
  onSelect: (code: string) => void
}

const cell = 'border-b border-border px-3 py-2 text-left align-top'

export function OfferComparison({ offers, selected, onSelect }: Props) {
  const rows: ReadonlyArray<readonly [string, (offer: CatalogueOffer) => string]> = [
    ['Price', (o) => (o.priceMinor === 0 ? 'Free' : formatEuros(o.priceMinor))],
    ['Unit', () => UNIT_LABEL],
    ...LIMIT_KEYS.map(
      (key) => [LIMIT_LABELS[key], (o: CatalogueOffer) => formatCount(o.limits[key])] as const
    ),
  ]
  return (
    <div className='mb-4 overflow-x-auto rounded-lg border border-border'>
      <table className='w-full border-collapse text-13'>
        <thead>
          <tr>
            <th className={cn(cell, 'font-normal text-subtle')} scope='col'>
              <span className='sr-only'>Offer</span>
            </th>
            {offers.map((offer) => (
              <th key={offer.code} className={cell} scope='col'>
                <label className='flex cursor-pointer items-center gap-2 font-medium'>
                  <input
                    type='radio'
                    name='deployment-offer'
                    value={offer.code}
                    checked={offer.code === selected}
                    onChange={() => onSelect(offer.code)}
                    className='size-4 accent-brand'
                  />
                  {offer.name}
                </label>
                {offer.description ? (
                  <span className='mt-1 block font-normal text-subtle'>{offer.description}</span>
                ) : null}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label} className='last:[&>*]:border-b-0'>
              <th className={cn(cell, 'font-normal text-muted-foreground')} scope='row'>
                {label}
              </th>
              {offers.map((offer) => (
                <td key={offer.code} className={cell}>
                  {value(offer)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
