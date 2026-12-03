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

const base = '/platform'

export const platformRoutes = [
  stub(`${base}/overview`, 'p-overview'),
  stub(`${base}/billing`, 'p-billing'),
  stub(`${base}/deployments`, 'p-deployments'),
  stub(`${base}/organisations`, 'p-organisations'),
  stub(`${base}/organisations/$organisationId`, 'p-organisations-detail'),
  stub(`${base}/dataplanes`, 'p-dataplanes'),
  stub(`${base}/dataplanes/$dataplaneId`, 'p-dataplanes-detail'),
  stub(`${base}/upgrades`, 'p-upgrades'),
  stub(`${base}/releases`, 'p-releases'),
  stub(`${base}/features`, 'p-features'),
  stub(`${base}/trail`, 'p-trail'),
]
