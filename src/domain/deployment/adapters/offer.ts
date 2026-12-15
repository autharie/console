import type { Schemas } from '@/api/api.client'

const LABELS: Record<Schemas.Offer, string> = {
  sandbox: 'Sandbox',
  free: 'Free',
  launch: 'Launch',
  dev: 'Dev',
  starter: 'Starter',
  standard: 'Business',
  scale: 'Enterprise',
  private: 'Enterprise',
}

export const offerLabel = (offer: Schemas.Offer | null | undefined): string =>
  offer ? LABELS[offer] : 'Custom'

const trim = (value: number) => String(Math.round(value * 10) / 10)

export const vcpus = (resources: Schemas.DeploymentResources) => resources.cpu_millis / 1000
export const gibibytes = (resources: Schemas.DeploymentResources) => resources.memory_mib / 1024

export const offerSpec = (resources: Schemas.DeploymentResources): string =>
  `${trim(vcpus(resources))} vCPU · ${trim(gibibytes(resources))} GiB · ${resources.storage_gib} GiB database`

export const offerSpecLong = (
  resources: Schemas.DeploymentResources,
  replicas?: number
): string => {
  const base = `${trim(vcpus(resources))} vCPU, ${trim(gibibytes(resources))} GiB, ${resources.storage_gib} GiB database`
  return replicas ? `${base}, ${replicas} ${replicas === 1 ? 'replica' : 'replicas'}` : base
}

export type OfferCard = {
  code: string
  name: string
  price: string
  spec: string
  storageGib: number
  open: boolean
  openedBy: string | null
  offer: Schemas.Offer
}

const CURRENCY: Record<string, string> = { eur: '€', usd: '$', gbp: '£' }

export const formatPrice = (monthly: number, currency: string): string => {
  const symbol = CURRENCY[currency.toLowerCase()] ?? `${currency.toUpperCase()} `
  const amount = monthly / 100
  return `${symbol}${Number.isInteger(amount) ? amount : amount.toFixed(2)}`
}

export function offerCards(
  tiers: ReadonlyArray<Schemas.TierResponse>,
  offers: ReadonlyArray<Schemas.OfferAvailability>
): OfferCard[] {
  return offers.map((availability) => {
    const tier = tiers.find((t) => t.offer === availability.offer)
    return {
      code: tier?.code ?? '',
      name: tier?.name ?? offerLabel(availability.offer),
      price: tier ? formatPrice(tier.monthly_price, tier.currency) : '—',
      spec: offerSpecLong(availability.resources),
      storageGib: availability.resources.storage_gib,
      open: availability.open,
      openedBy: availability.opened_by ?? null,
      offer: availability.offer,
    }
  })
}
