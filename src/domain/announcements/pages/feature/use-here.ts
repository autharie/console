import { useMemo } from 'react'

import { useOrganisations } from '@/api/shared.api'
import { isSpaceRoute, useRoute } from '@/lib/nav'

import type { PageIds } from '../../console-page'

/** The organisation, deployment and realm a page button resolves against. */
export function useHere(): { here: PageIds; settled: boolean } {
  const route = useRoute()
  const organisations = useOrganisations()
  const space = isSpaceRoute(route) && route.orgId ? route : null
  const orgId = space?.orgId ?? organisations.data?.[0]?.id ?? ''
  const deploymentId = space?.deploymentId ?? ''
  const realmId = space?.realmId ?? ''
  const here = useMemo(() => ({ orgId, deploymentId, realmId }), [orgId, deploymentId, realmId])
  return { here, settled: space !== null || !organisations.isLoading }
}
