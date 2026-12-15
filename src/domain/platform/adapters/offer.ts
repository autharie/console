import type { Schemas } from '@/api/api.client'

export const OFFER_ROWS = [
  { name: 'Sandbox', price: '€0', offer: 'sandbox' },
  { name: 'Free', price: '€0', offer: 'free' },
  { name: 'Business', price: '€390', offer: 'standard' },
  { name: 'Enterprise', price: 'Custom', offer: 'scale' },
] as const satisfies ReadonlyArray<{ name: string; price: string; offer: Schemas.Offer }>

type SwitchOffer = Exclude<Schemas.Offer, 'launch' | 'dev' | 'starter'>

const ROW_OF_OFFER: Record<SwitchOffer, number> = {
  sandbox: 0,
  free: 1,
  standard: 2,
  scale: 3,
  private: 3,
}

const HOSTED_NAMES: Record<Exclude<Schemas.Offer, SwitchOffer>, string> = {
  launch: 'Launch',
  dev: 'Dev',
  starter: 'Starter',
}

const isSwitchOffer = (offer: Schemas.Offer): offer is SwitchOffer =>
  offer !== 'launch' && offer !== 'dev' && offer !== 'starter'

export const offerRowIndex = (offer: SwitchOffer): number => ROW_OF_OFFER[offer]

export const offerDisplayName = (offer: Schemas.Offer | null | undefined): string => {
  if (!offer) return '—'
  return isSwitchOffer(offer) ? OFFER_ROWS[ROW_OF_OFFER[offer]].name : HOSTED_NAMES[offer]
}

export const toOfferSwitches = (views: ReadonlyArray<Schemas.TenantOfferView>): boolean[] =>
  OFFER_ROWS.map((_, index) =>
    views.some(
      (view) => isSwitchOffer(view.offer) && ROW_OF_OFFER[view.offer] === index && view.effective
    )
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
