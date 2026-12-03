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

const base = '/o/$orgId'

export const orgRoutes = [
  stub(`${base}/overview`, 'o-overview'),
  stub(`${base}/deployments`, 'o-deployments'),
  stub(`${base}/deployments/new`, 'o-deployments-new'),
  stub(`${base}/audit`, 'o-audit'),
  stub(`${base}/settings/general`, 'o-settings-general'),
  stub(`${base}/settings/members`, 'o-settings-members'),
  stub(`${base}/settings/roles`, 'o-settings-roles'),
  stub(`${base}/settings/billing`, 'o-settings-billing'),
  stub(`${base}/settings/usage`, 'o-settings-usage'),
  stub(`${base}/settings/cloud`, 'o-settings-cloud'),
  stub(`${base}/settings/tokens`, 'o-settings-tokens'),
  stub(`${base}/settings/danger`, 'o-settings-danger'),
]
