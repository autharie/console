import { createRoute } from '@tanstack/react-router'

import '@/domain/identity/register'
import {
  AgentActivityFeature,
  AgentListFeature,
  AgentPoliciesFeature,
  AgentServersFeature,
  AgentSettingsFeature,
} from '@/domain/identity/pages/feature/agents-feature'
import { ApplicationFeature } from '@/domain/identity/pages/feature/application-feature'
import { ApplicationsFeature } from '@/domain/identity/pages/feature/applications-feature'
import { NewApplicationFeature } from '@/domain/identity/pages/feature/new-application-feature'
import { OrganisationsFeature } from '@/domain/identity/pages/feature/organisations-feature'
import { OverviewFeature } from '@/domain/identity/pages/feature/overview-feature'
import { PendingFeature } from '@/domain/identity/pages/feature/pending-feature'
import {
  parseAgentActivity,
  parseAgentList,
  parseAgentPolicies,
  parseApplications,
  parseApplicationTab,
  parseDeliveries,
  parseOverview,
  parsePage,
  parseUsers,
} from '@/domain/identity/pages/feature/search'
import { RolesFeature } from '@/domain/identity/pages/feature/roles-feature'
import { UsersFeature } from '@/domain/identity/pages/feature/users-feature'
import {
  DeliveriesFeature,
  WebhooksFeature,
} from '@/domain/identity/pages/feature/webhooks-feature'
import { rootRoute } from '@/router'

const base = '/o/$orgId/deployments/$deploymentId/realms/$realmId'

export const identityRoutes = [
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/o/$orgId/deployments/$deploymentId/identity',
    component: PendingFeature,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/overview`,
    validateSearch: parseOverview,
    component: OverviewFeature,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/applications`,
    validateSearch: parseApplications,
    component: ApplicationsFeature,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/applications/new`,
    component: NewApplicationFeature,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/applications/$applicationId`,
    validateSearch: parseApplicationTab,
    component: ApplicationFeature,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/users`,
    validateSearch: parseUsers,
    component: UsersFeature,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/organisations`,
    validateSearch: parsePage,
    component: OrganisationsFeature,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/roles`,
    validateSearch: parsePage,
    component: RolesFeature,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/agents/clients`,
    validateSearch: parseAgentList,
    component: AgentListFeature,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/agents/servers`,
    validateSearch: parsePage,
    component: AgentServersFeature,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/agents/policies`,
    validateSearch: parseAgentPolicies,
    component: AgentPoliciesFeature,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/agents/activity`,
    validateSearch: parseAgentActivity,
    component: AgentActivityFeature,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/agents/settings`,
    validateSearch: parsePage,
    component: AgentSettingsFeature,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/webhooks`,
    validateSearch: parsePage,
    component: WebhooksFeature,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/webhooks/deliveries`,
    validateSearch: parseDeliveries,
    component: DeliveriesFeature,
  }),
]
