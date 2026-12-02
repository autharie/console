import {
  Navigate,
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import { DeploymentLayout } from '@/components/layout/deployment-layout'
import { OnboardingLayout } from '@/components/layout/onboarding-layout'
import { OrganisationLayout } from '@/components/layout/organisation-layout'
import { organisationPath } from '@/data/ids'
import PageBillingFeature from '@/domain/billing/pages/feature/page-billing-feature'
import PageCloudCredentialsFeature from '@/domain/cloud-providers/pages/feature/page-cloud-credentials-feature'
import PageDashboardFeature from '@/domain/dashboard/pages/feature/page-dashboard-feature'
import PageCreateDeploymentFeature from '@/domain/deployments/pages/feature/page-create-deployment-feature'
import PageDeploymentOverviewFeature from '@/domain/deployments/pages/feature/page-deployment-overview-feature'
import PageDeploymentsFeature from '@/domain/deployments/pages/feature/page-deployments-feature'
import PageAcceptInvitationFeature from '@/domain/organisations/pages/feature/page-accept-invitation-feature'
import PageCreateOrganisationFeature from '@/domain/organisations/pages/feature/page-create-organisation-feature'
import PageMembersFeature from '@/domain/organisations/pages/feature/page-members-feature'
import PageRolesFeature from '@/domain/organisations/pages/feature/page-roles-feature'
import PageOrganisationSettingsFeature from '@/domain/organisations/pages/feature/page-organisation-settings-feature'
import { NotInMockupPage } from '@/pages/not-in-mockup'
import { deploymentExtrasRoutes } from '@/routes/deployment-extras'
import { observabilityRoutes } from '@/routes/observability'
import { platformRoutes } from '@/routes/platform'

const rootRoute = createRootRoute({
  component: Outlet,
  notFoundComponent: () => <NotInMockupPage title='This address' />,
})

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: () => <Navigate to={organisationPath()} replace />,
})

/* ----------------------------------------------------------- organisation */

const organisationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/organisations/$organisationId',
  component: OrganisationLayout,
})

const organisationChildren = [
  ['/', PageDashboardFeature],
  ['/deployments', PageDeploymentsFeature],
  ['/deployments/create', PageCreateDeploymentFeature],
  ['/cloud-accounts', PageCloudCredentialsFeature],
  ['/members', PageMembersFeature],
  ['/roles', PageRolesFeature],
  ['/billing', PageBillingFeature],
  ['/settings', PageOrganisationSettingsFeature],
] as const

/* ------------------------------------------------------------- deployment */

const deploymentRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/organisations/$organisationId/deployments/$deploymentId',
  component: DeploymentLayout,
})

const deploymentOverviewRoute = createRoute({
  getParentRoute: () => deploymentRoute,
  path: '/',
  component: PageDeploymentOverviewFeature,
})

/* ------------------------------------------------------------- onboarding */

const onboardingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/organisations',
  component: OnboardingLayout,
})

const createOrganisationRoute = createRoute({
  getParentRoute: () => onboardingRoute,
  path: 'create',
  component: PageCreateOrganisationFeature,
})

const acceptInvitationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/invitations/accept',
  component: PageAcceptInvitationFeature,
})

const routeTree = rootRoute.addChildren([
  homeRoute,
  platformRoutes(rootRoute),
  organisationRoute.addChildren(
    organisationChildren.map(([path, component]) =>
      createRoute({ getParentRoute: () => organisationRoute, path, component })
    )
  ),
  deploymentRoute.addChildren([
    deploymentOverviewRoute,
    ...observabilityRoutes(deploymentRoute),
    ...deploymentExtrasRoutes(deploymentRoute),
  ]),
  onboardingRoute.addChildren([createOrganisationRoute]),
  acceptInvitationRoute,
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
