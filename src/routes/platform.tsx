import { createRoute, redirect, type AnyRoute } from '@tanstack/react-router'
import { PlatformLayout } from '@/components/layout/platform-layout'
import { platformPath } from '@/lib/paths'
import { PlatformDataplaneDetailPage } from '@/pages/platform/dataplane-detail'
import { PlatformDataplaneUpgradesPage } from '@/pages/platform/dataplane-upgrades'
import { PlatformDataplanesPage } from '@/pages/platform/dataplanes'
import { PlatformEstatePage } from '@/pages/platform/estate'
import { PlatformFeaturesPage } from '@/pages/platform/features'
import { PlatformOrganisationDetailPage } from '@/pages/platform/organisation-detail'
import { PlatformOrganisationsPage } from '@/pages/platform/organisations'
import { PlatformOverviewPage } from '@/pages/platform/overview'
import { PlatformReleasesPage } from '@/pages/platform/releases'
import { PlatformTrailPage } from '@/pages/platform/trail'

/**
 * The `/platform` section, mirroring the console's router.
 *
 * Outside any organisation, because a data plane hosts several of them and
 * the catalogue is offered to all of them.
 */
export function platformRoutes(rootRoute: AnyRoute): AnyRoute {
  const layout = createRoute({
    getParentRoute: () => rootRoute,
    path: '/platform',
    component: PlatformLayout,
  })

  // `/platform` on its own has no page: it is a section, not a screen.
  const index = createRoute({
    getParentRoute: () => layout,
    path: '/',
    beforeLoad: () => {
      throw redirect({ to: platformPath('/overview') })
    },
  })

  const overview = createRoute({
    getParentRoute: () => layout,
    path: '/overview',
    component: PlatformOverviewPage,
  })

  const dataplanes = createRoute({
    getParentRoute: () => layout,
    path: '/dataplanes',
    component: PlatformDataplanesPage,
  })

  const dataplaneDetail = createRoute({
    getParentRoute: () => layout,
    path: '/dataplanes/$dataplaneId',
    component: PlatformDataplaneDetailPage,
  })

  const dataplaneUpgrades = createRoute({
    getParentRoute: () => layout,
    path: '/dataplane-upgrades',
    component: PlatformDataplaneUpgradesPage,
  })

  const releases = createRoute({
    getParentRoute: () => layout,
    path: '/releases',
    component: PlatformReleasesPage,
  })

  const deployments = createRoute({
    getParentRoute: () => layout,
    path: '/deployments',
    component: PlatformEstatePage,
    // Narrowing to one organisation is a link somebody follows, so it lives
    // in the URL rather than in component state.
    validateSearch: (search: Record<string, unknown>) => ({
      organisation_id:
        typeof search.organisation_id === 'string' ? search.organisation_id : undefined,
    }),
  })

  const trail = createRoute({
    getParentRoute: () => layout,
    path: '/trail',
    component: PlatformTrailPage,
  })

  const features = createRoute({
    getParentRoute: () => layout,
    path: '/features',
    component: PlatformFeaturesPage,
  })

  const organisations = createRoute({
    getParentRoute: () => layout,
    path: '/organisations',
    component: PlatformOrganisationsPage,
  })

  const organisationDetail = createRoute({
    getParentRoute: () => layout,
    path: '/organisations/$organisationId',
    component: PlatformOrganisationDetailPage,
  })

  return layout.addChildren([
    index,
    overview,
    dataplanes,
    dataplaneDetail,
    dataplaneUpgrades,
    releases,
    deployments,
    trail,
    features,
    organisations,
    organisationDetail,
  ])
}
