import { createRoute } from '@tanstack/react-router'

import { ScreenStub } from '@/components/shell/screen-stub'
import { parseListSearch } from '@/lib/search'
import { rootRoute } from '@/router'

const stub = (path: string, name: string) =>
  createRoute({
    getParentRoute: () => rootRoute,
    path,
    validateSearch: parseListSearch,
    component: () => <ScreenStub name={name} />,
  })

const base = '/o/$orgId/deployments/$deploymentId/realms/$realmId/branding'

export const pageBuilderRoutes = [
  stub(`${base}/pages`, 'i-branding-pages'),
  stub(`${base}/theme`, 'i-branding-theme'),
  stub(`${base}/pages/$pageType/edit`, 'i-branding-pages-edit'),
]
