import { Icon } from '@/components/mockup/icons'
import { useDeployments, useOrganisations, useRealms } from '@/api/shared.api'
import { useSupportWaiting } from '@/api/support.api'
import { TABS, deploymentPath, realmPath, spacePath, type SpaceRoute } from '@/lib/nav'
import { cn } from '@/lib/utils'

import { NavLink } from './nav-link'

const tabBase =
  'flex h-11 flex-none items-center border-b-2 border-transparent px-2.5 font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-brand'

const spaceLink =
  'flex h-7 items-center gap-1.5 rounded-sm px-2.5 text-13 font-medium whitespace-nowrap text-muted-foreground transition-colors'

export function SpaceTabs({ route }: { route: SpaceRoute }) {
  const organisations = useOrganisations().data ?? []
  const deployments = useDeployments().data ?? []
  const realms = useRealms().data ?? []

  const orgId = route.orgId || organisations[0]?.id || ''
  const waiting = useSupportWaiting(orgId).data ?? 0
  const failed = deployments.filter(
    (d) => d.orgId === orgId && d.status === 'er' && !d.unreachableSince
  ).length

  const depId = route.deploymentId || deployments.find((d) => d.orgId === orgId)?.id || ''
  const realmId = route.realmId || realms.find((r) => r.deploymentId === depId)?.id || ''
  const ids = { orgId, deploymentId: depId, realmId }
  const deploymentLike = route.lv === 'd' || route.lv === 'i'

  return (
    <nav className='sticky top-0 z-20 border-b border-border bg-surface pr-4 pl-3'>
      <div className='scrollbar-none -mb-px flex items-center gap-1 overflow-x-auto'>
        {deploymentLike ? (
          <>
            <div
              aria-label='Space'
              className='mr-2.5 inline-flex flex-none gap-0.5 rounded-md bg-secondary p-0.5'
            >
              <NavLink
                dest={deploymentPath(orgId, depId)}
                className={cn(
                  spaceLink,
                  route.lv === 'd' && 'bg-background text-foreground shadow-seg'
                )}
              >
                <Icon name='server' className='size-3.5' />
                <span className='max-[860px]:hidden'>Infrastructure</span>
              </NavLink>
              <NavLink
                dest={realmPath(orgId, depId, realmId)}
                className={cn(
                  spaceLink,
                  route.lv === 'i' && 'bg-background text-foreground shadow-seg'
                )}
              >
                <Icon name='shield' className='size-3.5' />
                <span className='max-[860px]:hidden'>Identity</span>
              </NavLink>
            </div>
            <span className='mr-1.5 h-5 w-px flex-none bg-border' />
          </>
        ) : null}
        {route.lv === 'p' ? (
          <span className='mr-2.5 flex-none rounded-sm bg-foreground px-1.5 py-0.5 font-mono text-[11px] text-background'>
            STAFF
          </span>
        ) : null}
        {TABS[route.lv].map(([key, label]) => (
          <NavLink
            key={key}
            dest={spacePath(route.lv, ids, key)}
            className={cn(tabBase, route.p === key && 'border-brand text-brand')}
          >
            {label}
            {route.lv === 'o' && key === 'deployments' && failed ? (
              <span className='ml-1.5 rounded-sm bg-er-soft px-[5px] text-[11px] leading-4 text-er'>
                {failed} failed
              </span>
            ) : null}
            {route.lv === 'p' && key === 'overview' ? (
              <span className='ml-1.5 rounded-sm bg-er-soft px-[5px] text-[11px] leading-4 text-er'>
                2
              </span>
            ) : null}
            {route.lv === 'o' && key === 'support' && waiting ? (
              <span className='ml-1.5 rounded-sm bg-wa-soft px-[5px] text-[11px] leading-4 text-wa'>
                {waiting}
              </span>
            ) : null}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
