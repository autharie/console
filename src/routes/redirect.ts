import { createRoute, redirect } from '@tanstack/react-router'

import { realmPath, targetHref } from '@/lib/nav'
import { rootRoute } from '@/router'

export const brandingBase = '/o/$orgId/deployments/$deploymentId/realms/$realmId/branding'

export const toThemes = (path: string) =>
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${brandingBase}${path}`,
    beforeLoad: ({ params }) => {
      const ids = params as Record<string, string>
      throw redirect({
        href: targetHref(realmPath(ids.orgId, ids.deploymentId, ids.realmId, 'branding/themes')),
      })
    },
  })
