import { Outlet } from '@tanstack/react-router'
import { useMyPermissions } from '@/domain/organisations/hooks/use-my-permissions'
import { useOrganisationPath } from '@/domain/organisations/hooks/use-organisation-path'
import { NavTabs } from './nav-tabs'
import { organisationTabs } from './organisation-tabs'
import { TopBar } from './top-bar'

/** What a customer sees: the header, the organisation's tabs and the page. */
export function OrganisationLayout() {
  const organisationPath = useOrganisationPath()
  const { can } = useMyPermissions()

  const tabs = organisationTabs({ can, organisationPath, cloudAccounts: true })

  return (
    <div className='min-h-svh bg-background'>
      <header className='sticky top-0 z-20 border-b bg-background'>
        <TopBar />
        <NavTabs tabs={tabs} />
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  )
}
