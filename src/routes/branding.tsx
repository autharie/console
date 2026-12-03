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

export const brandingRoutes = [
  stub(`${base}/login`, 'i-branding-login'),
  stub(`${base}/domains`, 'i-branding-domains'),
  stub(`${base}/email`, 'i-branding-email'),
  stub(`${base}/phone`, 'i-branding-phone'),
]
