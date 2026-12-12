import { useEffect } from 'react'

import { useOrganisationOffers } from '@/api/organisation.api'
import { openDialog } from '@/components/mockup/layer'
import { go, orgPath } from '@/lib/nav'

import { FunnelPage } from './funnel-page'
import { NewDeploymentDialog } from './new-deployment-dialog'
import { useOrgPage } from './use-org-page'

export function NewDeploymentPage() {
  const { orgId } = useOrgPage('deployments/new')
  const offers = useOrganisationOffers(orgId)
  const several = (offers.data?.length ?? 0) > 1
  const ready = !offers.isLoading

  useEffect(() => {
    if (!orgId || !ready || several) return
    go(orgPath(orgId, 'deployments'), { replace: true })
    openDialog(<NewDeploymentDialog orgId={orgId} />)
  }, [orgId, ready, several])

  return several ? <FunnelPage /> : null
}
