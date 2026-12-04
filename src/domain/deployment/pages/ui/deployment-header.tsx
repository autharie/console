import type { ReactNode } from 'react'

import { Icon, PageHeader, StatusBadge, type StatusTone } from '@/components/mockup'
import { Button } from '@/components/ui/button'

import { FerrisKeyMark } from './ferriskey-mark'

type DeploymentHeaderProps = {
  name: string
  status: StatusTone
  statusLabel: string
  host: string
  actionsMenu: ReactNode
  onCopyIssuer: () => void
  onOpenAdmin: () => void
  adminPending?: boolean
}

export function DeploymentHeader({
  name,
  status,
  statusLabel,
  host,
  actionsMenu,
  onCopyIssuer,
  onOpenAdmin,
  adminPending = false,
}: DeploymentHeaderProps) {
  return (
    <PageHeader
      title={name}
      description={
        <span className='mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5'>
          <StatusBadge tone={status} loading={status === 'in'}>
            {statusLabel}
          </StatusBadge>
          <span className='inline-flex items-center'>
            <FerrisKeyMark />
            FerrisKey
          </span>
          <span className='text-subtle'>·</span>
          <span>{host}</span>
        </span>
      }
      actions={
        <>
          {actionsMenu}
          <Button onClick={onCopyIssuer}>
            <Icon name='copy' />
            Copy issuer
          </Button>
          <Button variant='pri' onClick={onOpenAdmin} disabled={adminPending}>
            Open admin console <Icon name='ext' />
          </Button>
        </>
      }
    />
  )
}
