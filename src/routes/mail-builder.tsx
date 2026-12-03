import { createRoute } from '@tanstack/react-router'

import { parseBuilderSearch } from '@/domain/email-templates/search'
import { EmailBuilderPage } from '@/domain/email-templates/pages/feature/builder-page'
import { TemplatesListPage } from '@/domain/email-templates/pages/feature/templates-list-page'
import { parseListSearch } from '@/lib/search'
import { rootRoute } from '@/router'

const base = '/o/$orgId/deployments/$deploymentId/realms/$realmId/branding'

const templatesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${base}/templates`,
  validateSearch: parseListSearch,
  component: TemplatesListPage,
})

const editRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${base}/templates/$templateId/edit`,
  validateSearch: parseBuilderSearch,
  component: EmailBuilderPage,
})

export const mailBuilderRoutes = [templatesRoute, editRoute]
