import { useExitSurveySummary } from '@/api/platform.api'
import { BillingPage } from '../ui/billing-page'
import { ExitSurveySection } from '../ui/exit-survey-section'
import { gate } from './gate'

export function BillingContainer() {
  const query = useExitSurveySummary()
  const state = gate(query)
  return (
    <BillingPage exits={state ?? (query.data ? <ExitSurveySection view={query.data} /> : null)} />
  )
}
