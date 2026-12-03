import {
  apiMessage,
  useDeploymentDetail,
  useIssueGrant,
  useReleaseAvailability,
  useUpgradeInFlight,
  useDeployment,
} from '@/api/deployment.api'
import { useIssuer } from '@/api/shared.api'
import { Icon } from '@/components/mockup'
import { Menu, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { deploymentPath, go, orgPath, withSearch } from '@/lib/nav'

import { nextRelease } from '../../adapters/upgrade'
import { isStopped } from '../../adapters/status'
import { DeploymentHeader } from '../ui/deployment-header'
import { showAdminAccess } from './admin-access'
import { confirmPause, confirmRestart, resumeDeployment } from './lifecycle'

type Props = { orgId: string; deploymentId: string; onUpgrade: () => void }

export function DeploymentHeaderFeature({ orgId, deploymentId, onUpgrade }: Props) {
  const deployment = useDeployment(deploymentId)
  const detail = useDeploymentDetail(deploymentId).data?.view
  const releases = useReleaseAvailability(deploymentId).data
  useUpgradeInFlight(deploymentId)
  const issue = useIssueGrant(deploymentId)
  const issuer = useIssuer().data ?? ''
  const host = detail?.hostname ?? (issuer ? new URL(issuer).host : '')
  const next = detail && releases ? nextRelease(releases, detail.version) : null
  const stopped = isStopped(detail?.status)

  const copyIssuer = () => {
    void navigator.clipboard?.writeText(host ? `https://${host}` : issuer)
    toast('Copied')
  }

  const openAdminConsole = () => {
    if (issue.isPending) return
    toast('Requesting admin access')
    issue.mutate(
      { who: 'You' },
      {
        onSuccess: (access) => showAdminAccess('Admin access issued', access),
        onError: (error) => toast(apiMessage(error)),
      }
    )
  }

  const actions = (
    <Menu
      anchor={
        <Button>
          Actions <Icon name='down' />
        </Button>
      }
      items={[
        ...(next ? [{ label: `Upgrade to ${next.version}…`, onSelect: onUpgrade }] : []),
        { label: 'Restart…', onSelect: () => confirmRestart(deploymentId) },
        {
          label: 'View logs',
          onSelect: () => go(deploymentPath(orgId, deploymentId, 'observability/logs')),
        },
        {
          label: 'Ask support…',
          onSelect: () =>
            go(
              withSearch(orgPath(orgId, 'support/new'), { type: 'deployment', dep: deploymentId })
            ),
        },
        null,
        stopped
          ? { label: 'Resume', onSelect: () => resumeDeployment(deploymentId) }
          : { label: 'Pause…', onSelect: () => confirmPause(deploymentId) },
        {
          label: 'Delete…',
          danger: true,
          onSelect: () => go(deploymentPath(orgId, deploymentId, 'settings/danger')),
        },
      ]}
    />
  )
  return (
    <DeploymentHeader
      name={deployment?.name ?? ''}
      status={deployment?.status ?? 'neutral'}
      statusLabel={deployment?.label ?? ''}
      host={host}
      actionsMenu={actions}
      onCopyIssuer={copyIssuer}
      onOpenAdmin={openAdminConsole}
      adminPending={issue.isPending}
    />
  )
}
