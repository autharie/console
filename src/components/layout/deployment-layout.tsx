import { Outlet, useParams } from '@tanstack/react-router'
import {
  Bot,
  Boxes,
  DatabaseBackup,
  LayoutGrid,
  Palette,
  Radar,
  Settings,
  ShieldCheck,
  Webhook,
} from 'lucide-react'
import { DEPLOYMENTS } from '@/data/fixtures'
import { deploymentPath, organisationPath } from '@/data/ids'
import { NavTabs, type Tab } from './nav-tabs'
import { TopBar, type Crumb } from './top-bar'

/**
 * A deployment gets the whole bar to itself: once one is open, everything on
 * screen is about that one instance.
 */
export function DeploymentLayout() {
  const { deploymentId } = useParams({ strict: false }) as { deploymentId?: string }
  const path = (suffix = '') => deploymentPath(deploymentId ?? '', suffix)

  const name = DEPLOYMENTS.find((entry) => entry.id === deploymentId)?.name

  const tabs: Tab[] = [
    { label: 'Overview', to: path(), icon: LayoutGrid, exact: true },
    { label: 'Observability', to: path('/observability'), icon: Radar },
    { label: 'Backups', to: path('/backups'), icon: DatabaseBackup },
    { label: 'Security', to: path('/security'), icon: ShieldCheck },
    { label: 'Branding', to: path('/branding'), icon: Palette },
    { label: 'Webhooks', to: path('/webhooks'), icon: Webhook },
    { label: 'Agents', to: path('/agents'), icon: Bot },
    { label: 'Settings', to: path('/settings'), icon: Settings },
  ]

  const crumbs: Crumb[] = [
    {
      label: 'Deployments',
      to: organisationPath('/deployments'),
      icon: <Boxes className='h-3.5 w-3.5 text-muted-foreground' />,
    },
    { label: name ?? 'Unknown deployment' },
  ]

  return (
    <div className='min-h-svh bg-background'>
      <header className='sticky top-0 z-20 border-b bg-background'>
        <TopBar crumbs={crumbs} />
        <NavTabs tabs={tabs} />
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  )
}
