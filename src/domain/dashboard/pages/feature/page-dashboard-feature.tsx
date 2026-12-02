import { useGetDeployments } from '@/api/deployment.api'
import { ORGANISATION_NAME } from '@/data/ids'
import { PageDashboard } from '../ui/page-dashboard'

export default function PageDashboardFeature() {
  const deployments = useGetDeployments()

  return (
    <PageDashboard
      organisationName={ORGANISATION_NAME}
      deployments={deployments.data ?? []}
      isLoading={deployments.isLoading}
    />
  )
}
