import { createRootRoute, createRoute, createRouter, redirect } from '@tanstack/react-router'

import { AcceptInvitationPage } from '@/domain/invitation/accept-page'
import { HomePage } from '@/components/shell/home-page'
import { NotInMockupPage } from '@/components/shell/not-in-mockup-page'
import { RootLayout } from '@/components/shell/root-layout'
import { SignInPage } from '@/components/shell/sign-in-page'
import { ensureOrganisations } from '@/api/shared.api'
import {
  authReady,
  handleCallback,
  isSignedIn,
  recoverFromCallbackFailure,
  safeReturnTo,
} from '@/lib/auth'
import { signInErrorHref } from '@/lib/auth/sign-in-error'
import { bindNavigator, targetHref } from '@/lib/nav'
import { brandingRoutes } from '@/routes/branding'
import { identityRoutes } from '@/routes/identity'
import { infraRoutes } from '@/routes/infra'
import { mailBuilderRoutes } from '@/routes/mail-builder'
import { themeRoutes } from '@/routes/theme'
import { orgRoutes } from '@/routes/org'
import { pageBuilderRoutes } from '@/routes/page-builder'
import { platformRoutes } from '@/routes/platform'
import { supportRoutes } from '@/routes/support'

const signInHref = (returnTo: string) =>
  returnTo === '/' ? '/signin' : `/signin?redirect=${encodeURIComponent(returnTo)}`

export const rootRoute = createRootRoute({
  beforeLoad: async ({ location }) => {
    await authReady
    if (location.pathname === '/callback') return
    const signedIn = isSignedIn()
    if (location.pathname === '/signin') {
      if (!signedIn) return
      const target = safeReturnTo(new URLSearchParams(location.searchStr).get('redirect'))
      throw redirect({ href: target ?? '/' })
    }
    if (!signedIn) throw redirect({ href: signInHref(location.href) })
  },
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
    (p) => `${realm(p)}/branding/themes`
  ),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/o/$orgId/deployments/$deploymentId/realms/$realmId/agents',
    beforeLoad: ({ params, location }) => {
      throw redirect({
        href: `${realm(params as Record<string, string>)}/agents/clients${location.searchStr}`,
      })
    },
  }),
  redirectTo('/platform', () => '/platform/overview'),
]

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: async () => {
    const organisations = await ensureOrganisations().catch(() => [])
    const first = organisations[0]
    if (first) throw redirect({ href: `/o/${first.id}/overview` })
  },
  component: HomePage,
})

const signInRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/signin',
  component: SignInPage,
})

const acceptInvitationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/invitations/accept',
  component: AcceptInvitationPage,
})

const callbackRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/callback',
  beforeLoad: async () => {
    let href: string
    try {
      href = await handleCallback()
    } catch (error) {
      await recoverFromCallbackFailure(error)
      throw redirect({ href: signInErrorHref('callback_failed') })
    }
    throw redirect({ href })
  },
})

const routeTree = rootRoute.addChildren([
  ...redirects,
  homeRoute,
  signInRoute,
  callbackRoute,
  acceptInvitationRoute,
  ...orgRoutes,
  ...infraRoutes,
  ...identityRoutes,
  ...brandingRoutes,
  ...mailBuilderRoutes,
  ...themeRoutes,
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
