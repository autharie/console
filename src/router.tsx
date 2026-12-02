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
import PageDashboardFeature from '@/domain/dashboard/pages/feature/page-dashboard-feature'
import PageMembersFeature from '@/domain/organisations/pages/feature/page-members-feature'
import PageRolesFeature from '@/domain/organisations/pages/feature/page-roles-feature'
import PageOrganisationSettingsFeature from '@/domain/organisations/pages/feature/page-organisation-settings-feature'
import { CloudAccountsPage } from '@/pages/cloud-accounts'
import { DeploymentOverviewPage } from '@/pages/deployment-overview'
import { DeploymentsPage } from '@/pages/deployments'
import { NewDeploymentPage } from '@/pages/new-deployment'
import { NotInMockupPage } from '@/pages/not-in-mockup'
import { AcceptInvitationPage } from '@/pages/onboarding/accept-invitation'
import { CreateOrganisationPage } from '@/pages/onboarding/create-organisation'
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
  ['/deployments', DeploymentsPage],
  ['/deployments/create', NewDeploymentPage],
  ['/cloud-accounts', CloudAccountsPage],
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
  component: DeploymentOverviewPage,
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
  component: CreateOrganisationPage,
})

const acceptInvitationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/invitations/accept',
  component: AcceptInvitationPage,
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
