import type { CatalogueOffer, OfferLocation } from '@/domain/offers/types'
import { offerAvailability } from '@/domain/offers/adapters/availability'
import { toRegion } from '@/domain/shared/adapters/region'

export type ProviderChoice = { id: string; name: string }

export type Picks = { offer: string; users: string; provider: string; region: string }

export type Placement = {
  users: number | null
  usersValid: boolean
  offer: CatalogueOffer | undefined
  provider: string | undefined
  regions: OfferLocation[]
  region: string | undefined
  ready: boolean
}

export const NO_PICKS: Picks = { offer: '', users: '', provider: '', region: '' }

export const parseUsers = (text: string): { valid: boolean; count: number | null } => {
  const value = text.trim()
  if (!value) return { valid: true, count: null }
  if (!/^\d+$/.test(value)) return { valid: false, count: null }
  const count = Number(value)
  return count > 0 && Number.isSafeInteger(count)
    ? { valid: true, count }
    : { valid: false, count: null }
}

export const recommendedOffer = (
  offers: ReadonlyArray<CatalogueOffer>,
  users: number | null
): CatalogueOffer | undefined =>
  offers
    .filter((offer) => offerAvailability(offer, users).selectable)
    .reduce<CatalogueOffer | undefined>(
      (best, offer) =>
        best === undefined || offer.priceIncludingTaxMinor < best.priceIncludingTaxMinor
          ? offer
          : best,
      undefined
    )

export const chosenOffer = (
  offers: ReadonlyArray<CatalogueOffer>,
  code: string,
  users: number | null = null
): CatalogueOffer | undefined => {
  const picked = offers.find((offer) => offer.code === code)
  return picked && offerAvailability(picked, users).selectable
    ? picked
    : recommendedOffer(offers, users)
}

export const locationsOf = (
  offer: CatalogueOffer | undefined,
  provider: string | undefined
): OfferLocation[] =>
  offer && provider ? offer.locations.filter((location) => location.provider === provider) : []

export const chosenProvider = (
  providers: ReadonlyArray<ProviderChoice>,
  id: string
): string | undefined =>
  providers.find((provider) => provider.id === id)?.id ??
  (providers.length === 1 ? providers[0].id : undefined)

export const chosenRegion = (
  locations: ReadonlyArray<OfferLocation>,
  region: string
): string | undefined => {
  const open = locations.filter((location) => location.in_stock)
  return open.find((location) => location.region === region)?.region ?? open[0]?.region
}

export const regionLabel = (key: string): string => {
  const region = toRegion(key)
  return region.country === 'this installation' ? key : `${region.city}, ${region.country}`
}

export const resolvePlacement = (
  offers: ReadonlyArray<CatalogueOffer>,
  providers: ReadonlyArray<ProviderChoice>,
  picks: Picks
): Placement => {
  const { valid: usersValid, count: users } = parseUsers(picks.users)
  const offer = chosenOffer(offers, picks.offer, users)
  const provider = chosenProvider(providers, picks.provider)
  const regions = locationsOf(offer, provider)
  const region = chosenRegion(regions, picks.region)
  return {
    users,
    usersValid,
    offer,
    provider,
    regions,
    region,
    ready: usersValid && Boolean(offer && provider && region),
  }
}
