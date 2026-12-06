import { useState } from 'react'

import { usePlatformOffers } from '@/api/platform.api'
import { openDialog } from '@/components/mockup/layer'
import { parsePagedSearch } from '../../search'
import { OffersPage } from '../ui/offers-page'
import { DeleteOfferDialog } from './delete-offer-dialog'
import { gate } from './gate'
import { useSearchState } from './use-search-state'
import { useOpenSheet, useUrlSheet } from './use-url-sheet'

export function OffersContainer() {
  const { search } = useSearchState(parsePagedSearch)
  const query = usePlatformOffers()
  const offers = query.data ?? []
  const [showLegacy, setShowLegacy] = useState(false)
  useUrlSheet(search.sheet)
  const openSheet = useOpenSheet()
  const state = gate(query)
  if (state) return state
  return (
    <OffersPage
      editable={offers.filter((o) => !o.legacy)}
      legacy={offers.filter((o) => o.legacy)}
      showLegacy={showLegacy}
      onToggleLegacy={() => setShowLegacy((shown) => !shown)}
      onNew={() => openSheet('offer:new')}
      onEdit={(offer) => openSheet(`offer:edit:${offer.code}`)}
      onDelete={(offer) => openDialog(<DeleteOfferDialog offer={offer} />)}
    />
  )
}
