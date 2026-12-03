import { useMemo } from 'react'

import { useCan, useOrgDeployments } from '@/api/organisation.api'
import { confirmByKey } from '@/components/mockup/layer'
import { paginate } from '@/components/mockup'

import { PERM } from '../../adapters/permissions'
import { isOutdated, needsAttention } from '../../lib/org-math'
import { DeploymentsView, type DeploymentFilter } from '../ui/deployments-view'
import { QueryGate } from '../ui/query-state'
import { useDeploymentActions } from './use-deployment-actions'
import { pageNumber, pageSizeOf, useOrgPage } from './use-org-page'

export function DeploymentsPage() {
  const { orgId, search, update } = useOrgPage('deployments')
  const query = useOrgDeployments(orgId)
  const deployments = query.data
  const actions = useDeploymentActions(orgId)
  const canCreate = useCan(orgId, PERM.createInstances)
  const canUpgrade = useCan(orgId, PERM.upgradeInstances)
  const filter: DeploymentFilter = search.filter ?? 'all'
  const q = search.q ?? ''
  const latest = actions.latestVersion

  const filtered = useMemo(() => {
    const term = q.toLowerCase()
    return (deployments ?? []).filter(
      (d) =>
        (filter === 'all' || (filter === 'att' ? needsAttention(d) : isOutdated(d, latest))) &&
        (!term || d.name.toLowerCase().includes(term) || d.region.toLowerCase().includes(term))
    )
  }, [deployments, filter, q, latest])

  return (
    <QueryGate error={query.error} ready={Boolean(deployments)} onRetry={query.refetch}>
      {deployments ? (
        <DeploymentsView
          orgId={orgId}
          rows={paginate(filtered, pageNumber(search), pageSizeOf(search)).rows}
          total={filtered.length}
          counts={{
            all: deployments.length,
            att: deployments.filter(needsAttention).length,
            old: deployments.filter((d) => isOutdated(d, latest)).length,
          }}
          filter={filter}
          q={q}
          page={pageNumber(search)}
          pageSize={pageSizeOf(search)}
          latestVersion={latest}
          canUpgrade={canUpgrade}
          canCreate={canCreate}
          onFilterChange={(next) =>
            update({ filter: next === 'all' ? undefined : next }, { resetPage: true })
          }
          onQueryChange={(next) =>
            update({ q: next || undefined }, { replace: true, resetPage: true })
          }
          onPageChange={(next) => update({ page: next })}
          onUpgradeAll={() => confirmByKey('upgradeall')}
          onOpen={actions.open}
          menuFor={actions.menuFor}
          onRetry={actions.retryDeployment}
          onContactSupport={actions.contactSupport}
        />
      ) : null}
    </QueryGate>
  )
}
