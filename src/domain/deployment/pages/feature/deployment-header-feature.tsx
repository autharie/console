import { useDeployment } from '@/api/deployment.api'
import { useIssuer } from '@/api/shared.api'
import { Box, Icon, RowList } from '@/components/mockup'
import { DialogText, infoDialog, Menu, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { deploymentPath, go, orgPath, withSearch } from '@/lib/nav'

import { DeploymentHeader } from '../ui/deployment-header'
import { confirmPause, confirmRestart } from './lifecycle'

type Props = { orgId: string; deploymentId: string; onUpgrade: () => void }

function openAdminConsole() {
  infoDialog(
    'Admin console opened',
    <>
      <DialogText>
        A new tab signed you in with a service account. It expires on its own.
      </DialogText>
      <Box>
        <RowList
          rows={[
            { label: 'Account', value: <span className='font-mono'>sa-nathael-7f3k</span> },
            { label: 'Expires', value: '10:11, in 15 min' },
            { label: 'Logged in', value: 'Audit logs' },
          ]}
        />
      </Box>
    </>
  )
}

export function DeploymentHeaderFeature({ orgId, deploymentId, onUpgrade }: Props) {
  const deployment = useDeployment(deploymentId)
  const issuer = useIssuer().data ?? ''
  const host = issuer ? new URL(issuer).host : ''
  const copyIssuer = () => {
    void navigator.clipboard?.writeText(issuer)
    toast('Copied')
  }
  const actions = (
    <Menu
      anchor={
        <Button>
          Actions <Icon name='down' />
        </Button>
      }
      items={[
        { label: 'Upgrade to 0.9.2…', onSelect: onUpgrade },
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
        { label: 'Pause…', onSelect: () => confirmPause(deploymentId) },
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
    />
  )
}
