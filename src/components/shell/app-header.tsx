import type { ReactNode } from 'react'

import { Icon, Sep } from '@/components/mockup/icons'
import { Logo } from '@/components/mockup/icons'
import { Menu, SwitcherPopover, openNotes, openSpotlight, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useDeployments, useOrganisations, useRealms } from '@/api/shared.api'
import {
  deploymentPath,
  go,
  orgPath,
  platformPath,
  realmPath,
  withSearch,
  type SpaceRoute,
  type Target,
} from '@/lib/nav'
import { cn } from '@/lib/utils'
import { useOpenSheet } from '@/lib/sheet-param'
import { useSession } from '@/store/session'

import { NavLink } from './nav-link'

const SUPPORT_ICON =
  'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6M12 17h.01'

const switchButton =
  'relative grid h-7 w-6 flex-none cursor-pointer place-items-center rounded-r-md border-0 bg-transparent p-0 text-subtle transition-colors before:absolute before:inset-y-[7px] before:left-0 before:w-px before:bg-border before:opacity-0 before:transition-opacity hover:bg-secondary hover:text-foreground hover:before:opacity-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand data-[state=open]:bg-secondary data-[state=open]:text-foreground data-[state=open]:before:opacity-100'

const crumbLink =
  'flex h-7 items-center gap-2 overflow-hidden rounded-md pr-2 pl-1.5 font-medium text-ellipsis whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand'

function Crumb({
  dest,
  avatar,
  label,
  small,
  switcher,
  collapse,
}: {
  dest: Target
  avatar: ReactNode
  label: string
  small?: string
  switcher?: 'org' | 'dep' | 'realm'
  collapse?: boolean
}) {
  return (
    <div
      data-crumb
      className={cn(
        'flex h-7 min-w-0 items-center rounded-md transition-colors',
        switcher && 'hover:bg-muted has-data-[state=open]:bg-muted'
      )}
    >
      <NavLink
        dest={dest}
        className={cn(
          crumbLink,
          switcher ? 'rounded-r-none hover:bg-secondary' : 'hover:bg-muted',
          collapse && 'max-[640px]:gap-0 max-[640px]:text-[0px]'
        )}
      >
        {avatar}
        {label}
        {small ? (
          <small className='text-xs font-normal text-subtle max-[860px]:hidden'>{small}</small>
        ) : null}
      </NavLink>
      {switcher ? <SwitcherPopover kind={switcher} className={switchButton} /> : null}
    </div>
  )
}

const CrumbSep = () => (
  <span className='flex flex-none text-track [&_.sep]:flex'>
    <Sep />
  </span>
)

export function AppHeader({ route }: { route: SpaceRoute }) {
  const { mode, user } = useSession()
  const accountName = user?.name || 'Nathael Bonnal'
  const accountEmail = user ? user.email : 'nathael@acme-sante.fr'
  const initials = accountName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')
  const openSheet = useOpenSheet()
  const organisationsQuery = useOrganisations()
  const organisations = organisationsQuery.data ?? []
  const deployments = useDeployments().data ?? []
  const realms = useRealms().data ?? []

  const org =
    organisations.find((o) => o.id === route.orgId) ?? (route.orgId ? undefined : organisations[0])
  const dep =
    deployments.find((d) => d.id === route.deploymentId) ??
    deployments.find((d) => d.orgId === org?.id)
  const realm =
    realms.find((r) => r.id === route.realmId) ?? realms.find((r) => r.deploymentId === dep?.id)

  const orgId = org?.id ?? route.orgId
  const homeTarget: Target =
    route.lv === 'p' ? platformPath('overview') : orgId ? orgPath(orgId) : { to: '/', params: {} }
  const consoleTarget: Target = orgId ? orgPath(orgId) : { to: '/', params: {} }
  const supportTarget = withSearch(
    orgPath(orgId, 'support/new'),
    route.lv === 'd' || route.lv === 'i' ? { type: 'deployment', dep: dep?.id ?? '' } : {}
  )
  const deploymentLike = route.lv === 'd' || route.lv === 'i'

  const check = (m: string) =>
    mode === m ? <Icon name='check' className='ml-auto size-4 text-brand' /> : null

  return (
    <header className='flex items-center gap-3 border-b border-border bg-surface py-2 pr-4 pl-3'>
      <NavLink
        dest={homeTarget}
        aria-label='Autharie'
        className='flex size-7 text-brand [&_svg]:size-7'
      >
        <Logo />
      </NavLink>
      <CrumbSep />
      <nav
        aria-label='Breadcrumb'
        className='flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden'
      >
        {route.lv === 'p' ? (
          <Crumb
            dest={platformPath('overview')}
            avatar={
              <span className='grid size-5 flex-none place-items-center rounded-sm bg-foreground text-[10px] font-medium text-background'>
                A
              </span>
            }
            label='Autharie Platform'
          />
        ) : (
          <>
            {!org && organisationsQuery.isLoading ? (
              <Skeleton className='h-5 w-32' aria-label='Loading organisation' />
            ) : null}
            {org ? (
              <Crumb
                dest={orgPath(org.id)}
                avatar={
                  <span className='grid size-5 flex-none place-items-center rounded-sm bg-brand-fixed text-[10px] font-medium text-white'>
                    {org.initials}
                  </span>
                }
                label={org.name}
                switcher='org'
                collapse={deploymentLike}
              />
            ) : null}
            {deploymentLike && org && dep ? (
              <>
                <CrumbSep />
                <Crumb
                  dest={deploymentPath(org.id, dep.id)}
                  avatar={
                    <span
                      className={cn(
                        'size-2 flex-none rounded-full',
                        dep.status === 'er' ? 'bg-er' : dep.status === 'in' ? 'bg-brand' : 'bg-ok'
                      )}
                    />
                  }
                  label={dep.name}
                  small='Deployment'
                  switcher='dep'
                />
              </>
            ) : null}
            {route.lv === 'i' && org && dep && realm ? (
              <div className='flex min-w-0 items-center gap-1.5 max-[640px]:hidden'>
                <CrumbSep />
                <Crumb
                  dest={realmPath(org.id, dep.id, realm.id)}
                  avatar={null}
                  label={realm.name}
                  small='Realm'
                  switcher='realm'
                />
              </div>
            ) : null}
          </>
        )}
      </nav>
      <div className='ml-auto flex flex-none items-center gap-2'>
        <button
          type='button'
          title='Notes de maquette'
          onClick={openNotes}
          className='h-7 flex-none cursor-pointer rounded-md border border-dashed border-border-strong bg-transparent px-2.5 text-xs font-medium whitespace-nowrap text-subtle hover:border-brand-container hover:text-brand max-[860px]:hidden'
        >
          Notes
        </button>
        <button
          type='button'
          onClick={openSpotlight}
          className='flex h-8 w-[200px] cursor-pointer items-center gap-2 rounded-md border border-border bg-background pr-1.5 pl-2.5 text-13 text-subtle transition-colors hover:border-border-strong max-[860px]:w-auto'
        >
          <Icon name='search' className='size-4' />
          <span className='max-[860px]:hidden'>Search…</span>
          <kbd className='ml-auto rounded-sm border border-border bg-surface px-1 font-mono text-[11px] leading-[18px] text-muted-foreground max-[860px]:hidden'>
            ⌘K
          </kbd>
        </button>
        {route.lv === 'p' || !orgId ? null : (
          <Button asChild>
            <NavLink dest={supportTarget}>
              <Icon d={SUPPORT_ICON} className='size-4' />
              Support
            </NavLink>
          </Button>
        )}
        <Button className='max-[640px]:hidden' onClick={() => toast('Opens docs.autharie.com')}>
          Docs
        </Button>
        <Menu
          width={240}
          anchor={
            <button
              type='button'
              aria-label='Account'
              className='grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-brand-container text-xs font-medium text-brand transition-colors'
            >
              {initials}
            </button>
          }
          items={[
            {
              label: (
                <span className='grid'>
                  {accountName}
                  <small className='m-0 font-normal text-subtle'>{accountEmail}</small>
                </span>
              ),
              onSelect: () => openSheet('profile'),
            },
            null,
            { label: 'Platform (staff)', pick: 'go:p/overview' },
            ...(route.lv === 'p' ? [{ label: 'Console', onSelect: () => go(consoleTarget) }] : []),
            null,
            'Theme',
            { label: <>Light{check('light')}</>, pick: 'act:theme:light' },
            { label: <>Dark{check('dark')}</>, pick: 'act:theme:dark' },
            { label: <>System{check('system')}</>, pick: 'act:theme:system' },
            null,
            { label: 'Switch account', pick: 'act:switchaccount' },
            { label: 'Sign out', pick: 'act:signout' },
          ]}
        />
      </div>
    </header>
  )
}
