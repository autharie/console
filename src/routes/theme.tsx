import { createRoute } from '@tanstack/react-router'

import { parseThemeSearch } from '@/domain/auth-pages/pages/feature/theme-paths'
import { ThemeScreen } from '@/domain/auth-pages/pages/feature/theme-screen'
import { ThemesScreen } from '@/domain/auth-pages/pages/feature/themes-screen'
import { rootRoute } from '@/router'

import { brandingBase, toThemes } from './redirect'

const themesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${brandingBase}/themes`,
  component: ThemesScreen,
})

const themeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${brandingBase}/themes/$themeId`,
  validateSearch: parseThemeSearch,
  component: ThemeScreen,
})

export const themeRoutes = [themesRoute, themeRoute, toThemes('/theme')]
