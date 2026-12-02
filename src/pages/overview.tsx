import { PageDashboard } from '@/domain/dashboard/pages/ui/page-dashboard'
import { DEPLOYMENTS } from '@/data/fixtures'
import { ORGANISATION_NAME } from '@/data/ids'

export function OverviewPage() {
  return (
    <PageDashboard
      organisationName={ORGANISATION_NAME}
      deployments={DEPLOYMENTS}
      isLoading={false}
    />
  )
}
