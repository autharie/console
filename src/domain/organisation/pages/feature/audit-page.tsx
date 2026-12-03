import { useMemo } from 'react'

import { useAudit, useOrgDeployments } from '@/api/organisation.api'
import { paginate } from '@/components/mockup'
import { toast } from '@/components/mockup/layer'

import { AuditView, ALL_DEPLOYMENTS } from '../ui/audit-view'
import { useOpenSheet, useSheetFromUrl } from './use-sheet-param'
import { pageNumber, pageSizeOf, useOrgPage } from './use-org-page'
import { AUDIT_ACTORS } from '../../data/audit'

const SHEETS = ['audit']

export function AuditPage() {
  const { orgId, search, update } = useOrgPage('audit')
  const events = useAudit().data
  const deployments = useOrgDeployments(orgId).data
  const openSheet = useOpenSheet()
  useSheetFromUrl(SHEETS)

  const actor = search.actor ?? AUDIT_ACTORS[0]
  const deployment = search.deployment ?? ALL_DEPLOYMENTS
  const days = search.days ?? '7'

  const filtered = useMemo(
    () =>
      (events ?? []).filter(
        (e) =>
          e.ageDays < Number(days) &&
          (actor === AUDIT_ACTORS[0] || e.actor === actor) &&
          (deployment === ALL_DEPLOYMENTS || e.target.startsWith(deployment))
      ),
    [events, actor, deployment, days]
  )

  if (!events || !deployments) return null
  const page = paginate(filtered, pageNumber(search), pageSizeOf(search))

  return (
    <AuditView
      rows={page.rows}
      total={page.total}
      page={pageNumber(search)}
      pageSize={pageSizeOf(search)}
      actor={actor}
      deployment={deployment}
      days={days}
      deploymentNames={deployments.map((d) => d.name)}
      onActorChange={(next) => update({ actor: next }, { resetPage: true })}
      onDeploymentChange={(next) => update({ deployment: next }, { resetPage: true })}
      onDaysChange={(next) =>
        update({ days: next === '7' ? undefined : next }, { resetPage: true })
      }
      onPageChange={(next) => update({ page: next })}
      onOpen={(event) => openSheet(`audit:${event.id}`)}
      onExport={() => toast('audit-2026-12.csv downloaded')}
    />
  )
}
