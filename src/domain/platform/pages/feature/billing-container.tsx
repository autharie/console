import { useMemo } from 'react'

import { useExitReasons } from '@/api/platform.api'
import { buildBillingView } from '../../billing-view'
import { selectionOf } from '../../range'
import { parseBillingSearch } from '../../search'
import { BillingPage } from '../ui/billing-page'
import { RangeControl } from './range-control'
import { useSearchState } from './use-search-state'
import type { BillingMetricKey } from '../../metrics'

export function BillingContainer() {
  const { search, update } = useSearchState(parseBillingSearch)
  const exits = useExitReasons().data ?? []
  const metric: BillingMetricKey = search.bm ?? 'mrr'
  const view = useMemo(
    () => buildBillingView(selectionOf(search), search.offer, metric),
    [search, metric]
  )
  return (
    <BillingPage
      range={<RangeControl search={search} update={(patch) => update(patch)} />}
      view={view}
      offer={search.offer}
      onOffer={(offer) => update({ offer })}
      metric={metric}
      onMetric={(key) => update({ bm: key === 'mrr' ? undefined : (key as BillingMetricKey) })}
      exits={exits}
    />
  )
}
