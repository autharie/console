import { useGetDataplanes, useGetEstate, useGetSignals, useGetTenants } from '@/api/platform.api'
import { PageOverview } from '../ui/page-overview'

export default function PageOverviewFeature() {
  const signals = useGetSignals()
  const estate = useGetEstate()
  const dataplanes = useGetDataplanes()
  const tenants = useGetTenants()

  return (
    <PageOverview
      signals={signals.data ?? []}
      signalsLoading={signals.isLoading}
      deploymentsCount={estate.data?.length ?? 0}
      deploymentsLoading={estate.isLoading}
      dataplanesCount={dataplanes.data?.length ?? 0}
      dataplanesLoading={dataplanes.isLoading}
      organisationsCount={tenants.data?.length ?? 0}
      organisationsLoading={tenants.isLoading}
    />
  )
}
