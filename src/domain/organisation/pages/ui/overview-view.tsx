import type { ReactNode } from 'react'

import { Icon, PageHeader } from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import { Button } from '@/components/ui/button'
import { orgPath } from '@/lib/nav'
import { Box } from '@/components/mockup'
import type { MenuEntry } from '@/components/mockup/layer'
import type { Deployment, Member } from '@/domain/shared/types'

import type { AttentionItem, AvailabilitySummary, BillingSummary } from '../../types'
import { AttentionBox } from './attention-box'
import { DeploymentsTable } from './deployments-table'
import { OrgGlance } from './glance-tiles'
import {
  ActivityBox,
  type ActivityItem,
  ForecastBox,
  OnboardingBox,
  type OnboardingTargets,
} from './overview-side-boxes'

export type OverviewViewProps = {
  orgId: string
  orgName: string
  deployments: ReadonlyArray<Deployment>
  members: ReadonlyArray<Member>
  pendingEmails: ReadonlyArray<string>
  attention: ReadonlyArray<AttentionItem>
  targets: OnboardingTargets
  maxUsers: number
  latestVersion: string | null
  availability: AvailabilitySummary | null
  bill: BillingSummary | null
  activity: ReadonlyArray<ActivityItem> | null
  canCreate?: boolean
  onOpenDeployment: (deployment: Deployment) => void
  onRetry: (deployment: Deployment) => void
  onUpgrade: (deploymentId: string) => void
  onContactSupport: () => void
  menuFor: (deployment: Deployment) => ReadonlyArray<MenuEntry>
}

export function NewDeploymentButton({
  orgId,
  disabled,
}: {
  orgId: string
  disabled?: boolean
}): ReactNode {
  if (disabled) {
    return (
      <Button variant='pri' disabled>
        <Icon name='plus' />
        New deployment
      </Button>
    )
  }
  return (
    <Button variant='pri' asChild>
      <NavLink dest={orgPath(orgId, 'deployments/new')}>
        <Icon name='plus' />
        New deployment
      </NavLink>
    </Button>
  )
}

export function OverviewView(props: OverviewViewProps) {
  const { orgId, deployments } = props
  return (
    <>
      <PageHeader
        title='Overview'
        description={`${props.orgName} · ${deployments.length ? `${deployments.length} deployments` : 'No deployment yet'}`}
        actions={<NewDeploymentButton orgId={orgId} disabled={props.canCreate === false} />}
      />
      <OrgGlance
        deployments={deployments}
        members={props.members}
        pendingEmails={props.pendingEmails}
        orgId={orgId}
        maxUsers={props.maxUsers}
        availability={props.availability}
        bill={props.bill}
      />
      <div className='mt-6'>
        <AttentionBox
          items={props.attention}
          orgId={orgId}
          onRetry={(id) => {
            const target = deployments.find((d) => d.id === id)
            if (target) props.onRetry(target)
          }}
          onUpgrade={props.onUpgrade}
          onContactSupport={props.onContactSupport}
        />
      </div>
      <div className='mt-6 grid grid-cols-[minmax(0,1fr)_360px] gap-6 max-lg:grid-cols-1'>
        <div className='grid content-start gap-6'>
          <Box
            title='Deployments'
            actions={
              <NavLink
                dest={orgPath(orgId, 'deployments')}
                className='text-[13px] text-muted-foreground hover:text-brand'
              >
                See all
              </NavLink>
            }
          >
            <DeploymentsTable
              compact
              deployments={deployments}
              latestVersion={props.latestVersion}
              onOpen={props.onOpenDeployment}
              menuFor={props.menuFor}
              onRetry={props.onRetry}
              onContactSupport={props.onContactSupport}
            />
          </Box>
          <OnboardingBox
            orgId={orgId}
            seatsUsed={props.members.length}
            maxUsers={props.maxUsers}
            targets={props.targets}
          />
        </div>
        <div className='grid content-start gap-6'>
          <ForecastBox deployments={deployments} />
          <ActivityBox orgId={orgId} items={props.activity} />
        </div>
      </div>
    </>
  )
}
