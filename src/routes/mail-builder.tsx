import { createRoute } from '@tanstack/react-router'

import { EmailBuilderPage } from '@/domain/email-templates/pages/feature/builder-page'
import { parseBuilderSearch } from '@/domain/email-templates/search'
import { rootRoute } from '@/router'

const base = '/o/$orgId/deployments/$deploymentId/realms/$realmId/branding'

const editRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${base}/templates/$templateId/edit`,
  validateSearch: parseBuilderSearch,
  component: EmailBuilderPage,
})

export const mailBuilderRoutes = [editRoute]
