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
import { BillingPage } from '@/pages/billing'
import { CloudAccountsPage } from '@/pages/cloud-accounts'
import { DeploymentOverviewPage } from '@/pages/deployment-overview'
import { DeploymentsPage } from '@/pages/deployments'
import { MembersPage } from '@/pages/members'
import { NewDeploymentPage } from '@/pages/new-deployment'
import { NotInMockupPage } from '@/pages/not-in-mockup'
import { AcceptInvitationPage } from '@/pages/onboarding/accept-invitation'
import { CreateOrganisationPage } from '@/pages/onboarding/create-organisation'
import { OverviewPage } from '@/pages/overview'
import { RolesPage } from '@/pages/roles'
import { SettingsPage } from '@/pages/settings'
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
  ['/', OverviewPage],
  ['/deployments', DeploymentsPage],
  ['/deployments/create', NewDeploymentPage],
  ['/cloud-accounts', CloudAccountsPage],
  ['/members', MembersPage],
  ['/roles', RolesPage],
  ['/billing', BillingPage],
  ['/settings', SettingsPage],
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
