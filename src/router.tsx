import { createRootRoute, createRoute, createRouter, redirect } from '@tanstack/react-router'

import { NotInMockupPage } from '@/components/shell/not-in-mockup-page'
import { RootLayout } from '@/components/shell/root-layout'
import { SignInPage } from '@/components/shell/sign-in-page'
import { ID } from '@/domain/shared/data/ids'
import { bindNavigator, targetHref } from '@/lib/nav'
import { brandingRoutes } from '@/routes/branding'
import { identityRoutes } from '@/routes/identity'
import { infraRoutes } from '@/routes/infra'
import { mailBuilderRoutes } from '@/routes/mail-builder'
import { orgRoutes } from '@/routes/org'
import { pageBuilderRoutes } from '@/routes/page-builder'
import { platformRoutes } from '@/routes/platform'
import { supportRoutes } from '@/routes/support'

export const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotInMockupPage,
})

const redirectTo = (path: string, to: (params: Record<string, string>) => string) =>
  createRoute({
    getParentRoute: () => rootRoute,
    path,
    beforeLoad: ({ params }) => {
      throw redirect({ href: to(params as Record<string, string>) })
    },
  })

const org = (p: Record<string, string>) => `/o/${p.orgId}`
const dep = (p: Record<string, string>) => `${org(p)}/deployments/${p.deploymentId}`
const realm = (p: Record<string, string>) => `${dep(p)}/realms/${p.realmId}`

const redirects = [
  redirectTo('/', () => `/o/${ID.org.acmeSante}/overview`),
  redirectTo('/o/$orgId', (p) => `${org(p)}/overview`),
  redirectTo('/o/$orgId/settings', (p) => `${org(p)}/settings/general`),
  redirectTo('/o/$orgId/deployments/$deploymentId', (p) => `${dep(p)}/overview`),
  redirectTo(
    '/o/$orgId/deployments/$deploymentId/observability',
    (p) => `${dep(p)}/observability/logs`
  ),
  redirectTo('/o/$orgId/deployments/$deploymentId/settings', (p) => `${dep(p)}/settings/general`),
  redirectTo('/o/$orgId/deployments/$deploymentId/realms/$realmId', (p) => `${realm(p)}/overview`),
  redirectTo(
    '/o/$orgId/deployments/$deploymentId/realms/$realmId/branding',
    (p) => `${realm(p)}/branding/login`
  ),
  redirectTo('/platform', () => '/platform/overview'),
]

const signInRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/signin',
  component: SignInPage,
})

const routeTree = rootRoute.addChildren([
  ...redirects,
  signInRoute,
  ...orgRoutes,
  ...infraRoutes,
  ...identityRoutes,
  ...brandingRoutes,
  ...mailBuilderRoutes,
  ...pageBuilderRoutes,
  ...supportRoutes,
  ...platformRoutes,
])

export const router = createRouter({ routeTree, defaultPreload: 'intent' })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

bindNavigator({
  navigate: (target, replace) => {
    const href = targetHref(target)
    if (href === router.state.location.href) return
    if (replace) router.history.replace(href)
    else router.history.push(href)
  },
  pathname: () => router.state.location.pathname,
})
