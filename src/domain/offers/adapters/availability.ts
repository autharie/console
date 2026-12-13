import type { CatalogueOffer } from '../types'

export type Availability = { selectable: true } | { selectable: false; label: string }

export const offerAvailability = (offer: CatalogueOffer, users: number | null): Availability => {
  if (!offer.inStock) return { selectable: false, label: 'Out of stock' }
  const cap = offer.limits.users
  if (users !== null && cap !== null && cap < users) {
    return { selectable: false, label: `Up to ${cap} users` }
  }
  return { selectable: true }
}
