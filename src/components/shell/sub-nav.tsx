import type { ReactNode } from 'react'

import { SUB, spacePath, type SpaceRoute } from '@/lib/nav'
import { cn } from '@/lib/utils'

import { NavLink } from './nav-link'

export function SubNav({ route }: { route: SpaceRoute }) {
  const groups = SUB[route.sk] ?? []
  const ids = { orgId: route.orgId, deploymentId: route.deploymentId, realmId: route.realmId }
  return (
    <aside className='border-r border-border py-6 pr-3 pl-1 max-[860px]:border-r-0 max-[860px]:border-b max-[860px]:px-4 max-[860px]:py-2'>
      <div className='sticky top-[68px] grid gap-0.5 max-[860px]:static max-[860px]:flex max-[860px]:overflow-x-auto'>
        {groups.map(([label, items], gi) => (
          <div key={gi} className='contents'>
            <div className='min-h-2 px-2.5 pt-2.5 pb-1 font-mono text-xs text-subtle max-[860px]:hidden'>
              {label}
            </div>
            {items.map(([key, text]) => (
              <NavLink
                key={key}
                dest={spacePath(route.lv, ids, `${route.p}/${key}`)}
                className={cn(
                  'flex h-8 items-center rounded-md px-2.5 text-[13.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground max-[860px]:whitespace-nowrap',
                  route.sub === key && 'bg-brand-soft text-brand',
                  key === 'danger' && 'text-er hover:text-er'
                )}
              >
                {text}
              </NavLink>
            ))}
          </div>
        ))}
      </div>
    </aside>
  )
}

export function SubNavLayout({
  route,
  narrow,
  children,
}: {
  route: SpaceRoute
  narrow?: boolean
  children: ReactNode
}) {
  return (
    <div className='mx-auto grid min-h-[calc(100dvh-105px)] max-w-[1280px] grid-cols-[208px_minmax(0,1fr)] max-[860px]:grid-cols-1'>
      <SubNav route={route} />
      <div
        className={cn(
          'pt-6 pr-4 pb-24 pl-8 max-[860px]:px-4 max-[860px]:pt-5',
          narrow && 'max-w-[808px]'
        )}
      >
        {children}
      </div>
    </div>
  )
}
