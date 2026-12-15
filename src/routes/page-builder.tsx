import { createRoute, redirect } from '@tanstack/react-router'

import { DefaultPageScreen } from '@/domain/auth-pages/pages/feature/default-page-screen'
import { BuilderRoute } from '@/domain/auth-pages/pages/feature/builder-route'
import { parseBuilderSearch } from '@/domain/auth-pages/pages/feature/builder-search'
import { realmPath, targetHref } from '@/lib/nav'
import { rootRoute } from '@/router'

import { brandingBase, toThemes } from './redirect'

const defaultPageRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${brandingBase}/themes/default/pages/$pageType`,
  validateSearch: parseBuilderSearch,
  component: DefaultPageScreen,
})

const defaultEditRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${brandingBase}/themes/default/pages/$pageType/edit`,
  beforeLoad: ({ params }) => {
    const { orgId, deploymentId, realmId, pageType } = params
    throw redirect({
      href: targetHref(
        realmPath(orgId, deploymentId, realmId, `branding/themes/default/pages/${pageType}`)
      ),
    })
  },
})

const builderRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${brandingBase}/themes/$themeId/pages/$pageType/edit`,
  validateSearch: parseBuilderSearch,
  component: BuilderRoute,
})

export const pageBuilderRoutes = [
  defaultPageRoute,
  defaultEditRoute,
  builderRoute,
  toThemes('/pages'),
  toThemes('/pages/$pageType/edit'),
]
