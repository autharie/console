import { createRoute } from '@tanstack/react-router'

import { BuilderRoute } from '@/domain/auth-pages/pages/feature/builder-route'
import { parseBuilderSearch } from '@/domain/auth-pages/pages/feature/builder-search'
import { rootRoute } from '@/router'

import { brandingBase, toThemes } from './redirect'

const builderRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${brandingBase}/themes/$themeId/pages/$pageType/edit`,
  validateSearch: parseBuilderSearch,
  component: BuilderRoute,
})

export const pageBuilderRoutes = [
  builderRoute,
  toThemes('/pages'),
  toThemes('/pages/$pageType/edit'),
]
