import { useMemo } from 'react'

import { useInvitations, useOrgDeployments, useOrgMembers } from '@/api/organisation.api'
import { useRealms } from '@/api/shared.api'
import { deploymentPath, realmPath } from '@/lib/nav'

import { buildAttention } from '../../lib/org-math'
import { OverviewView } from '../ui/overview-view'
import { useDeploymentActions } from './use-deployment-actions'
import { useOrgPage } from './use-org-page'

export function OverviewPage() {
  const { orgId, orgName } = useOrgPage('overview')
  const deployments = useOrgDeployments(orgId).data
  const members = useOrgMembers().data
  const invitations = useInvitations().data
  const realms = useRealms().data
  const actions = useDeploymentActions(orgId)
  const attention = useMemo(() => buildAttention(deployments ?? []), [deployments])

  const targets = useMemo(() => {
    const first = deployments?.[0]
    if (!first) return { email: null, backups: null }
    const realm = realms?.find((r) => r.deploymentId === first.id)
    return {
      email: realm ? realmPath(orgId, first.id, realm.id, 'branding/email') : null,
      backups: deploymentPath(orgId, first.id, 'backups'),
    }
  }, [deployments, realms, orgId])

  if (!deployments || !members || !invitations) return null

  return (
    <OverviewView
      orgId={orgId}
      orgName={orgName}
      deployments={deployments}
      members={members}
      pendingEmails={invitations.map((i) => i.email)}
      attention={attention}
      targets={targets}
      onOpenDeployment={actions.open}
      onRetry={actions.retryDeployment}
      onUpgrade={actions.upgrade}
      onContactSupport={actions.contactSupport}
      menuFor={actions.menuFor}
    />
  )
}
