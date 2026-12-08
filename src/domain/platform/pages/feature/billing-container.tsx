import { useExitSurveySummary, useRevenue } from '@/api/platform.api'
import { REVENUE_DAYS } from '../../adapters/revenue'
import { parseBillingSearch } from '../../search'
import { BillingPage } from '../ui/billing-page'
import { ExitSurveySection } from '../ui/exit-survey-section'
import { gate } from './gate'
import { useSearchState } from './use-search-state'

export function BillingContainer() {
  const { search, update } = useSearchState(parseBillingSearch)
  const days = search.days ?? REVENUE_DAYS[0]
  const revenue = useRevenue(days)
  const exitSurveys = useExitSurveySummary()
  const exitState = gate(exitSurveys)
  return (
    <BillingPage
      days={days}
      onDays={(next) => update({ days: next === REVENUE_DAYS[0] ? undefined : next })}
      revenue={revenue.data}
      state={gate(revenue)}
      exits={exitState ?? (exitSurveys.data ? <ExitSurveySection view={exitSurveys.data} /> : null)}
    />
  )
}
