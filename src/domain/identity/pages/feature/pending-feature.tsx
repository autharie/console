import { useEffect } from 'react'

import { useDeployments, useRealms } from '@/api/shared.api'
import { EmptyState } from '@/components/mockup'
import { go, realmPath } from '@/lib/nav'

import { PendingPage, type PendingKind } from '../ui/pending-page'
import { useRealmIds } from './hooks'

export function PendingFeature() {
  const { orgId, deploymentId } = useRealmIds()
  const deployments = useDeployments()
  const realms = useRealms()
  const deployment = (deployments.data ?? []).find((d) => d.id === deploymentId)
  const realm = (realms.data ?? []).find((r) => r.deploymentId === deploymentId)

  useEffect(() => {
    if (realm) go(realmPath(orgId, deploymentId, realm.id), { replace: true })
  }, [realm, orgId, deploymentId])

  if (!deployments.data || realm) return <EmptyState>Loading…</EmptyState>

  const kind: PendingKind =
    deployment?.status === 'in'
      ? 'provisioning'
      : deployment?.unreachableSince
        ? 'unreachable'
        : deployment?.status === 'er'
          ? 'failed'
          : 'none'

  return <PendingPage kind={kind} name={deployment?.name ?? ''} />
}
