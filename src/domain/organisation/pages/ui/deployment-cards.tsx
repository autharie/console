import type { ReactNode } from 'react'

import { StatusDot, Tag } from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import { FerrisKeyMark } from '@/domain/deployment/pages/ui/ferriskey-mark'
import type { Deployment } from '@/domain/shared/types'
import { deploymentPath } from '@/lib/nav'

import { isOutdated } from '../../lib/org-math'

type DeploymentCardsProps = {
  deployments: ReadonlyArray<Deployment>
  latestVersion: string | null
}

export function DeploymentCards({ deployments, latestVersion }: DeploymentCardsProps): ReactNode {
  return (
    <div className='grid grid-cols-2 gap-4 p-4 max-sm:grid-cols-1'>
      {deployments.map((d) => (
        <NavLink
          key={d.id}
          dest={deploymentPath(d.orgId, d.id)}
          className='flex flex-col gap-4 rounded-lg border border-border bg-background p-4 transition-colors hover:border-brand focus-visible:outline-2 focus-visible:outline-brand'
        >
          <span className='flex items-center gap-3'>
            <span className='flex size-12 flex-none items-center justify-center rounded-lg bg-muted'>
              <FerrisKeyMark size={32} />
            </span>
            <span className='min-w-0'>
              <span className='block truncate font-medium'>{d.name}</span>
              <span className='block truncate text-[12.5px] text-subtle'>
                {d.plan} · {d.region}
              </span>
            </span>
          </span>
          <span className='flex flex-wrap items-center gap-x-3 gap-y-1'>
            <StatusDot tone={d.status}>{d.label}</StatusDot>
            <span className='font-mono text-[12.5px] text-muted-foreground'>{d.version}</span>
            {isOutdated(d, latestVersion) && d.status === 'ok' ? (
              <Tag tone='br'>{latestVersion} available</Tag>
            ) : null}
          </span>
        </NavLink>
      ))}
    </div>
  )
}
