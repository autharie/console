import { createRoute } from '@tanstack/react-router'

import { BuilderRoute } from '@/domain/auth-pages/pages/feature/builder-route'
import { parseBuilderSearch } from '@/domain/auth-pages/pages/feature/builder-search'
import { AuthPagesScreen } from '@/domain/auth-pages/pages/feature/pages-screen'
import { ThemeScreen } from '@/domain/auth-pages/pages/feature/theme-screen'
import { parseListSearch } from '@/lib/search'
import { rootRoute } from '@/router'

const base = '/o/$orgId/deployments/$deploymentId/realms/$realmId/branding'

const pagesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${base}/pages`,
  validateSearch: parseListSearch,
  component: AuthPagesScreen,
})

const themeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${base}/theme`,
  validateSearch: parseListSearch,
  component: ThemeScreen,
})

const builderRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${base}/pages/$pageType/edit`,
  validateSearch: parseBuilderSearch,
  component: BuilderRoute,
})

export const pageBuilderRoutes = [pagesRoute, themeRoute, builderRoute]
