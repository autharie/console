import { createRoute } from '@tanstack/react-router'

import '@/domain/deployment/register'
import {
  BackupsPage,
  DangerPage,
  GeneralPage,
  LogsPage,
  OverviewPage,
  ResourcesPage,
  SecurityPage,
  TracesPage,
  UsagePage,
  VersionPage,
} from '@/domain/deployment/pages/feature/route-pages'
import {
  parseBackupsSearch,
  parseLogsSearch,
  parseOverviewSearch,
  parseSecuritySearch,
  parseSheetSearch,
  parseTracesSearch,
  parseUsageSearch,
} from '@/domain/deployment/search'
import { rootRoute } from '@/router'

const base = '/o/$orgId/deployments/$deploymentId'

const noSearch = (): Record<string, never> => ({})

export const infraRoutes = [
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/overview`,
    validateSearch: parseOverviewSearch,
    component: OverviewPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/observability/logs`,
    validateSearch: parseLogsSearch,
    component: LogsPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/observability/traces`,
    validateSearch: parseTracesSearch,
    component: TracesPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/observability/usage`,
    validateSearch: parseUsageSearch,
    component: UsagePage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/backups`,
    validateSearch: parseBackupsSearch,
    component: BackupsPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/security`,
    validateSearch: parseSecuritySearch,
    component: SecurityPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/settings/general`,
    validateSearch: noSearch,
    component: GeneralPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/settings/resources`,
    validateSearch: parseSheetSearch,
    component: ResourcesPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/settings/version`,
    validateSearch: parseBackupsSearch,
    component: VersionPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/settings/danger`,
    validateSearch: noSearch,
    component: DangerPage,
  }),
]
