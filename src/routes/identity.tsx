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

const base = '/o/$orgId/deployments/$deploymentId/realms/$realmId'

export const identityRoutes = [
  stub(`${base}/overview`, 'i-overview'),
  stub(`${base}/applications`, 'i-applications'),
  stub(`${base}/users`, 'i-users'),
  stub(`${base}/organisations`, 'i-organisations'),
  stub(`${base}/roles`, 'i-roles'),
  stub(`${base}/agents`, 'i-agents'),
  stub(`${base}/webhooks`, 'i-webhooks'),
  stub(`${base}/webhooks/deliveries`, 'i-webhooks-deliveries'),
]
