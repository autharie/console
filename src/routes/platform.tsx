import { createRoute, redirect, type AnyRoute } from '@tanstack/react-router'
import { PlatformLayout } from '@/components/layout/platform-layout'
import { platformPath } from '@/lib/paths'
import PageDataplaneDetailFeature from '@/domain/dataplanes/pages/feature/page-dataplane-detail-feature'
import PageDataplanesFeature from '@/domain/dataplanes/pages/feature/page-dataplanes-feature'
import PageFeaturesFeature from '@/domain/features/pages/feature/page-features-feature'
import PageDataplaneUpgradesFeature from '@/domain/platform/pages/feature/page-dataplane-upgrades-feature'
import PageEstateFeature from '@/domain/platform/pages/feature/page-estate-feature'
import PageFleetTrailFeature from '@/domain/platform/pages/feature/page-fleet-trail-feature'
import PageOrganisationsFeature from '@/domain/platform/pages/feature/page-organisations-feature'
import PageOverviewFeature from '@/domain/platform/pages/feature/page-overview-feature'
import PageTenantDetailFeature from '@/domain/platform/pages/feature/page-tenant-detail-feature'
import PageReleasesFeature from '@/domain/releases/pages/feature/page-releases-feature'
export function platformRoutes(rootRoute: AnyRoute): AnyRoute {
  const layout = createRoute({
    getParentRoute: () => rootRoute,
    path: '/platform',
    component: PlatformLayout,
  })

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
    component: PageOverviewFeature,
  })

  const dataplanes = createRoute({
    getParentRoute: () => layout,
    path: '/dataplanes',
    component: PageDataplanesFeature,
  })

  const dataplaneDetail = createRoute({
    getParentRoute: () => layout,
    path: '/dataplanes/$dataplaneId',
    component: PageDataplaneDetailFeature,
  })

  const dataplaneUpgrades = createRoute({
    getParentRoute: () => layout,
    path: '/dataplane-upgrades',
    component: PageDataplaneUpgradesFeature,
  })

  const releases = createRoute({
    getParentRoute: () => layout,
    path: '/releases',
    component: PageReleasesFeature,
  })

  const deployments = createRoute({
    getParentRoute: () => layout,
    path: '/deployments',
    component: PageEstateFeature,
    validateSearch: (search: Record<string, unknown>) => ({
      organisation_id:
        typeof search.organisation_id === 'string' ? search.organisation_id : undefined,
    }),
  })

  const trail = createRoute({
    getParentRoute: () => layout,
    path: '/trail',
    component: PageFleetTrailFeature,
  })

  const features = createRoute({
    getParentRoute: () => layout,
    path: '/features',
    component: PageFeaturesFeature,
  })

  const organisations = createRoute({
    getParentRoute: () => layout,
    path: '/organisations',
    component: PageOrganisationsFeature,
  })

  const organisationDetail = createRoute({
    getParentRoute: () => layout,
    path: '/organisations/$organisationId',
    component: PageTenantDetailFeature,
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
