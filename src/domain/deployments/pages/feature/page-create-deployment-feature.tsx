import { useGetBillingAccount } from '@/api/billing.api'
import { useGetOffers, useGetReleases } from '@/api/deployment.api'
import PageCreateDeployment from '../ui/page-create-deployment'

export default function PageCreateDeploymentFeature() {
  const offers = useGetOffers()
  const releases = useGetReleases()
  const account = useGetBillingAccount()

  return (
    <PageCreateDeployment
      onSubmit={() => undefined}
      offers={offers.data ?? []}
      offersLoading={offers.isLoading}
      releases={releases.data ?? []}
      releasesLoading={releases.isLoading}
      tiers={[]}
      tiersLoading={false}
      billing={{ canManage: true, account: account.data ?? null }}
    />
  )
}
