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

const base = '/o/$orgId/deployments/$deploymentId'

export const infraRoutes = [
  stub(`${base}/overview`, 'd-overview'),
  stub(`${base}/observability/logs`, 'd-observability-logs'),
  stub(`${base}/observability/traces`, 'd-observability-traces'),
  stub(`${base}/observability/usage`, 'd-observability-usage'),
  stub(`${base}/backups`, 'd-backups'),
  stub(`${base}/security`, 'd-security'),
  stub(`${base}/settings/general`, 'd-settings-general'),
  stub(`${base}/settings/resources`, 'd-settings-resources'),
  stub(`${base}/settings/version`, 'd-settings-version'),
  stub(`${base}/settings/danger`, 'd-settings-danger'),
]
