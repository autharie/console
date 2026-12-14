import { createRoute } from '@tanstack/react-router'

import { parseThemeSearch } from '@/domain/auth-pages/pages/feature/theme-paths'
import { DefaultThemeScreen } from '@/domain/auth-pages/pages/feature/default-theme-screen'
import { ThemeScreen } from '@/domain/auth-pages/pages/feature/theme-screen'
import { ThemesScreen } from '@/domain/auth-pages/pages/feature/themes-screen'
import { rootRoute } from '@/router'

import { brandingBase, toThemes } from './redirect'

const themesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${brandingBase}/themes`,
  component: ThemesScreen,
})

const defaultThemeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${brandingBase}/themes/default`,
  component: DefaultThemeScreen,
})

const themeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${brandingBase}/themes/$themeId`,
  validateSearch: parseThemeSearch,
  component: ThemeScreen,
})

export const themeRoutes = [themesRoute, defaultThemeRoute, themeRoute, toThemes('/theme')]
