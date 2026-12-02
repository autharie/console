import { createRoute, type AnyRoute } from '@tanstack/react-router'
import { DeploymentObservabilityLayout } from '@/components/layout/deployment-observability-layout'
import { DeploymentTabLayout } from '@/components/layout/deployment-tab-layout'
import PageBackupsFeature from '@/domain/backups/pages/feature/page-backups-feature'
import PageNetworkAccessFeature from '@/domain/deployments/pages/feature/page-network-access-feature'
import PageLogsFeature from '@/domain/logs/pages/feature/page-logs-feature'
import PageTracesFeature from '@/domain/traces/pages/feature/page-traces-feature'
import PageUsageFeature from '@/domain/usage/pages/feature/page-usage-feature'

export function observabilityRoutes(deploymentRoute: AnyRoute): AnyRoute[] {
  const observabilityRoute = createRoute({
    getParentRoute: () => deploymentRoute,
    path: '/observability',
    component: DeploymentObservabilityLayout,
  })
  const logsRoute = createRoute({
    getParentRoute: () => observabilityRoute,
    path: '/',
    component: PageLogsFeature,
  })
  const tracesRoute = createRoute({
    getParentRoute: () => observabilityRoute,
    path: '/traces',
    component: PageTracesFeature,
  })
  const usageRoute = createRoute({
    getParentRoute: () => observabilityRoute,
    path: '/usage',
    component: PageUsageFeature,
  })
  const tabRoute = createRoute({
    getParentRoute: () => deploymentRoute,
    id: 'deployment-tab-backups-security',
    component: DeploymentTabLayout,
  })
  const backupsRoute = createRoute({
    getParentRoute: () => tabRoute,
    path: '/backups',
    component: PageBackupsFeature,
  })
  const securityRoute = createRoute({
    getParentRoute: () => tabRoute,
    path: '/security',
    component: PageNetworkAccessFeature,
  })

  return [
    observabilityRoute.addChildren([logsRoute, tracesRoute, usageRoute]),
    tabRoute.addChildren([backupsRoute, securityRoute]),
  ]
}
