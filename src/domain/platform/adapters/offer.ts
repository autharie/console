import type { Schemas } from '@/api/api.client'

export const OFFER_ROWS = [
  { name: 'Sandbox', price: '€0', offer: 'sandbox' },
  { name: 'Starter', price: '€49', offer: 'free' },
  { name: 'Business', price: '€390', offer: 'standard' },
  { name: 'Enterprise', price: 'Custom', offer: 'scale' },
] as const satisfies ReadonlyArray<{ name: string; price: string; offer: Schemas.Offer }>

const ROW_OF_OFFER: Record<Schemas.Offer, number> = {
  sandbox: 0,
  free: 1,
  standard: 2,
  scale: 3,
  private: 3,
}

export const offerRowIndex = (offer: Schemas.Offer): number => ROW_OF_OFFER[offer]

export const offerDisplayName = (offer: Schemas.Offer | null | undefined): string =>
  offer ? OFFER_ROWS[ROW_OF_OFFER[offer]].name : '—'

export const toOfferSwitches = (views: ReadonlyArray<Schemas.TenantOfferView>): boolean[] =>
  OFFER_ROWS.map((_, index) =>
    views.some((view) => ROW_OF_OFFER[view.offer] === index && view.effective)
  )

export const offerWrites = (
  views: ReadonlyArray<Schemas.TenantOfferView>,
  index: number,
  on: boolean
): Array<{ offer: Schemas.Offer; open: boolean }> => {
  const writes: Array<{ offer: Schemas.Offer; open: boolean }> = [
    { offer: OFFER_ROWS[index].offer, open: on },
  ]
  const privateOn = views.some((view) => view.offer === 'private' && view.effective)
  if (index === 3 && !on && privateOn) writes.push({ offer: 'private', open: false })
  return writes
}
