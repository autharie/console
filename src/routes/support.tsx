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

export const supportRoutes = [
  stub('/o/$orgId/support', 'o-support'),
  stub('/o/$orgId/support/new', 'o-support-new'),
  stub('/o/$orgId/support/$ticketId', 'o-support-ticket'),
  stub('/platform/support', 'p-support'),
  stub('/platform/support/$ticketId', 'p-support-ticket'),
]
