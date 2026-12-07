import { createRoute } from '@tanstack/react-router'

import '@/domain/organisation/register'
import { AuditPage } from '@/domain/organisation/pages/feature/audit-page'
import { DeploymentsPage } from '@/domain/organisation/pages/feature/deployments-page'
import { NewDeploymentPage } from '@/domain/organisation/pages/feature/new-deployment-page'
import { OverviewPage } from '@/domain/organisation/pages/feature/overview-page'
import {
  BillingPage,
  CloudPage,
  DangerPage,
  GeneralPage,
  MembersPage,
  RolesPage,
  TokensPage,
  UsagePage,
} from '@/domain/organisation/pages/feature/settings-pages'
import { parseOrgSearch } from '@/domain/organisation/search'
import { rootRoute } from '@/router'

const base = '/o/$orgId'

const page = (path: string, component: () => React.JSX.Element | null) =>
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/${path}`,
    validateSearch: parseOrgSearch,
    component,
  })

export const orgRoutes = [
  page('overview', OverviewPage),
  page('deployments', DeploymentsPage),
  page('deployments/new', NewDeploymentPage),
  page('audit', AuditPage),
  page('settings/general', GeneralPage),
  page('settings/members', MembersPage),
  page('settings/roles', RolesPage),
  page('settings/billing', BillingPage),
  page('settings/usage', UsagePage),
  page('settings/cloud', CloudPage),
  page('settings/tokens', TokensPage),
  page('settings/danger', DangerPage),
]
