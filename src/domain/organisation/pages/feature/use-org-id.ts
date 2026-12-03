import { isSpaceRoute, useRoute } from '@/lib/nav'

export function useOrgId() {
  const route = useRoute()
  return isSpaceRoute(route) ? route.orgId : ''
}
