import { useMemo } from 'react'

import { useOrgDeployments } from '@/api/organisation.api'
import { confirmByKey } from '@/components/mockup/layer'
import { paginate } from '@/components/mockup'

import { isOutdated, needsAttention } from '../../lib/org-math'
import { DeploymentsView, type DeploymentFilter } from '../ui/deployments-view'
import { useDeploymentActions } from './use-deployment-actions'
import { pageNumber, pageSizeOf, useOrgPage } from './use-org-page'

export function DeploymentsPage() {
  const { orgId, search, update } = useOrgPage('deployments')
  const deployments = useOrgDeployments(orgId).data
  const actions = useDeploymentActions(orgId)
  const filter: DeploymentFilter = search.filter ?? 'all'
  const q = search.q ?? ''

  const filtered = useMemo(() => {
    const term = q.toLowerCase()
    return (deployments ?? []).filter(
      (d) =>
        (filter === 'all' || (filter === 'att' ? needsAttention(d) : isOutdated(d))) &&
        (!term || d.name.includes(term) || d.region.toLowerCase().includes(term))
    )
  }, [deployments, filter, q])

  if (!deployments) return null

  const counts = {
    all: deployments.length,
    att: deployments.filter(needsAttention).length,
    old: deployments.filter(isOutdated).length,
  }
  const page = paginate(filtered, pageNumber(search), pageSizeOf(search))

  return (
    <DeploymentsView
      orgId={orgId}
      rows={page.rows}
      total={page.total}
      counts={counts}
      filter={filter}
      q={q}
      page={pageNumber(search)}
      pageSize={pageSizeOf(search)}
      onFilterChange={(next) =>
        update({ filter: next === 'all' ? undefined : next }, { resetPage: true })
      }
      onQueryChange={(next) => update({ q: next || undefined }, { replace: true, resetPage: true })}
      onPageChange={(next) => update({ page: next })}
      onUpgradeAll={() => confirmByKey('upgradeall')}
      onOpen={actions.open}
      menuFor={actions.menuFor}
      onRetry={actions.retryDeployment}
      onContactSupport={actions.contactSupport}
    />
  )
}
