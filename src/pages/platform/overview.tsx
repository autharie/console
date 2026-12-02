import { PageOverview } from '@/domain/platform/pages/ui/page-overview'
import { ESTATE } from '@/data/platform/estate'
import { SIGNALS } from '@/data/platform/signals'
import { useDataplanes, useTenants } from './platform-store'

export function PlatformOverviewPage() {
  const dataplanes = useDataplanes()
  const tenants = useTenants()

  return (
    <PageOverview
      signals={SIGNALS}
      signalsLoading={false}
      deploymentsCount={ESTATE.length}
      deploymentsLoading={false}
      dataplanesCount={dataplanes.length}
      dataplanesLoading={false}
      organisationsCount={tenants.length}
      organisationsLoading={false}
    />
  )
}
