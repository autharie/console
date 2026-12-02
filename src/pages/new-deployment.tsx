import PageCreateDeployment from '@/domain/deployments/pages/ui/page-create-deployment'
import { BILLING_ACCOUNT, OFFERS, RELEASES } from '@/data/fixtures'

export function NewDeploymentPage() {
  return (
    <PageCreateDeployment
      onSubmit={() => undefined}
      offers={OFFERS}
      offersLoading={false}
      releases={RELEASES}
      releasesLoading={false}
      tiers={[]}
      tiersLoading={false}
      billing={{ canManage: true, account: BILLING_ACCOUNT }}
    />
  )
}
