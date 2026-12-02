import { createRoute, type AnyRoute } from '@tanstack/react-router'
import { DeploymentObservabilityLayout } from '@/components/layout/deployment-observability-layout'
import { DeploymentTabLayout } from '@/components/layout/deployment-tab-layout'
import { BackupsPage } from '@/pages/observability/backups'
import { LogsPage } from '@/pages/observability/logs'
import { SecurityPage } from '@/pages/observability/security'
import { TracesPage } from '@/pages/observability/traces'
import { UsagePage } from '@/pages/observability/usage'

/**
 * Observability (logs, traces, usage behind a side nav), Backups and Security,
 * to attach under `/organisations/$organisationId/deployments/$deploymentId`.
 */
export function observabilityRoutes(deploymentRoute: AnyRoute): AnyRoute[] {
  // Logs is the index, the way Settings' General sits at bare `/settings`.
  const observabilityRoute = createRoute({
    getParentRoute: () => deploymentRoute,
    path: '/observability',
    component: DeploymentObservabilityLayout,
  })
  const logsRoute = createRoute({
    getParentRoute: () => observabilityRoute,
    path: '/',
    component: LogsPage,
  })
  const tracesRoute = createRoute({
    getParentRoute: () => observabilityRoute,
    path: '/traces',
    component: TracesPage,
  })
  const usageRoute = createRoute({
    getParentRoute: () => observabilityRoute,
    path: '/usage',
    component: UsagePage,
  })

  // Backups and security are top tabs of their own: one page in the padded frame.
  // The id differs from the console's `deployment-tab` so another section
  // building the same layout cannot collide with this one.
  const tabRoute = createRoute({
    getParentRoute: () => deploymentRoute,
    id: 'deployment-tab-backups-security',
    component: DeploymentTabLayout,
  })
  const backupsRoute = createRoute({
    getParentRoute: () => tabRoute,
    path: '/backups',
    component: BackupsPage,
  })
  const securityRoute = createRoute({
    getParentRoute: () => tabRoute,
    path: '/security',
    component: SecurityPage,
  })

  return [
    observabilityRoute.addChildren([logsRoute, tracesRoute, usageRoute]),
    tabRoute.addChildren([backupsRoute, securityRoute]),
  ]
}
