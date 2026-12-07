import { useMemo } from 'react'

import {
  useAudit,
  useCan,
  useInvitations,
  useOrgAvailability,
  useOrgDeployments,
  useOrgMembers,
  useDeploymentsBilling,
  useStatements,
} from '@/api/organisation.api'
import { useOrganisation, useRealms } from '@/api/shared.api'
import { deploymentPath, realmPath } from '@/lib/nav'

import { PERM } from '../../adapters/permissions'
import { buildAttention } from '../../lib/org-math'
import { LoadError, LoadingBlock } from '../ui/query-state'
import { OverviewView } from '../ui/overview-view'
import { useDeploymentActions } from './use-deployment-actions'
import { useOrgPage } from './use-org-page'

const ACTIVITY_ROWS = 4

export function OverviewPage() {
  const { orgId, orgName } = useOrgPage('overview')
  const deployments = useOrgDeployments(orgId)
  const members = useOrgMembers(orgId)
  const invitations = useInvitations(orgId)
  const organisation = useOrganisation(orgId)
  const statements = useStatements(orgId)
  const billing = useDeploymentsBilling(orgId)
  const audit = useAudit(orgId)
  const availability = useOrgAvailability(orgId, deployments.data ?? [])
  const realms = useRealms().data
  const actions = useDeploymentActions(orgId)
  const canCreate = useCan(orgId, PERM.createInstances)
  const attention = useMemo(
    () => buildAttention(deployments.data ?? [], actions.latestVersion),
    [deployments.data, actions.latestVersion]
  )

  const targets = useMemo(() => {
    const first = deployments.data?.[0]
    if (!first) return { email: null, backups: null }
    const realm = realms?.find((r) => r.deploymentId === first.id)
    return {
      email: realm ? realmPath(orgId, first.id, realm.id, 'branding/email') : null,
      backups: deploymentPath(orgId, first.id, 'backups'),
    }
  }, [deployments.data, realms, orgId])

  const activity = useMemo(
    () =>
      audit.data?.slice(0, ACTIVITY_ROWS).map((e) => ({
        id: e.id,
        name: e.target,
        detail: `${e.action} by ${e.actor}`,
        time: e.time,
      })) ?? (audit.error ? [] : null),
    [audit.data, audit.error]
  )

  const error = deployments.error ?? members.error ?? invitations.error
  if (error && !deployments.data) return <LoadError error={error} onRetry={deployments.refetch} />
  if (!deployments.data || !members.data) return <LoadingBlock />

  return (
    <OverviewView
      orgId={orgId}
      orgName={orgName}
      deployments={deployments.data}
      members={members.data}
      pendingEmails={(invitations.data ?? []).map((i) => i.email)}
      attention={attention}
      targets={targets}
      maxUsers={organisation.data?.maxUsers ?? members.data.length}
      latestVersion={actions.latestVersion}
      availability={deployments.data.length ? availability.data : null}
      bill={
        statements.data
          ? { ...statements.data.summary, monthly: billing.data?.monthly ?? '—' }
          : null
      }
      activity={activity}
      canCreate={canCreate}
      onOpenDeployment={actions.open}
      onRetry={actions.retryDeployment}
      onUpgrade={actions.upgrade}
      onContactSupport={actions.contactSupport}
      menuFor={actions.menuFor}
    />
  )
}
