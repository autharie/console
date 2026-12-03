import { closeLayer, registerSheet } from '@/components/mockup/layer'
import { DEPLOYMENTS } from '@/domain/shared/data/deployments'
import { ID } from '@/domain/shared/data/ids'
import { currentRoute, go, isSpaceRoute, orgPath, withSearch } from '@/lib/nav'

function openNewRequest() {
  const route = currentRoute()
  const orgId = isSpaceRoute(route) && route.orgId ? route.orgId : ID.org.acmeSante
  const failed = DEPLOYMENTS.find((d) => d.orgId === orgId && d.failure)
  const target = orgPath(orgId, 'support/new')
  closeLayer()
  go(
    failed
      ? withSearch(target, { type: 'deployment', dep: failed.id, ref: 'deployment banner' })
      : target
  )
}

registerSheet('support', () => {
  queueMicrotask(openNewRequest)
  return null
})
