import { createRoute } from '@tanstack/react-router'

import { ThemeScreen } from '@/domain/auth-pages/pages/feature/theme-screen'
import { parseListSearch } from '@/lib/search'
import { rootRoute } from '@/router'

const base = '/o/$orgId/deployments/$deploymentId/realms/$realmId/branding'

const themeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${base}/theme`,
  validateSearch: parseListSearch,
  component: ThemeScreen,
})

export const themeRoutes = [themeRoute]
