import { useState } from 'react'

import { useOrganisationOffers, useProviders } from '@/api/organisation.api'

import { NO_PICKS, resolvePlacement, type Picks } from '../../adapters/placement'

export function usePlacement(orgId: string) {
  const offersQuery = useOrganisationOffers(orgId)
  const providersQuery = useProviders()
  const [picks, setPicks] = useState<Picks>(NO_PICKS)
  const offers = offersQuery.data ?? []
  const providers = providersQuery.data ?? []
  const placement = resolvePlacement(offers, providers, picks)
  const onPick = (patch: Partial<Picks>) => setPicks((current) => ({ ...current, ...patch }))
  return { offers, providers, picks, placement, onPick, providersQuery }
}
