import { useMemo } from 'react'

import { useAudit, useOrgDeployments, useOrgMembers } from '@/api/organisation.api'
import { paginate } from '@/components/mockup'
import { toast } from '@/components/mockup/layer'

import { auditActors, auditCsv, auditFilename, filterAudit } from '../../adapters/audit'
import { AuditView, ALL_DEPLOYMENTS } from '../ui/audit-view'
import { QueryGate } from '../ui/query-state'
import { useOpenSheet, useSheetFromUrl } from '@/lib/sheet-param'
import { pageNumber, pageSizeOf, useOrgPage } from './use-org-page'

const SHEETS = ['audit']
const ALL_ACTORS = 'All members'

function downloadCsv(content: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function AuditPage() {
  const { orgId, search, update } = useOrgPage('audit')
  const audit = useAudit(orgId)
  const events = audit.data
  const deployments = useOrgDeployments(orgId).data
  const members = useOrgMembers(orgId).data
  const openSheet = useOpenSheet()
  useSheetFromUrl(SHEETS)

  const actor = search.actor ?? ALL_ACTORS
  const deployment = search.deployment ?? ALL_DEPLOYMENTS
  const days = search.days ?? '7'

  const filtered = useMemo(
    () =>
      filterAudit(events ?? [], {
        actor,
        deployment,
        days: Number(days),
        allActors: ALL_ACTORS,
        allDeployments: ALL_DEPLOYMENTS,
      }),
    [events, actor, deployment, days]
  )
  const actors = useMemo(
    () => [
      ALL_ACTORS,
      ...auditActors(
        events ?? [],
        (members ?? []).map((m) => m.name)
      ),
    ],
    [events, members]
  )

  const page = paginate(filtered, pageNumber(search), pageSizeOf(search))

  return (
    <QueryGate error={audit.error} ready={Boolean(events && deployments)} onRetry={audit.refetch}>
      <AuditView
        rows={page.rows}
        total={page.total}
        page={pageNumber(search)}
        pageSize={pageSizeOf(search)}
        actor={actor}
        actors={actors}
        deployment={deployment}
        days={days}
        deploymentNames={(deployments ?? []).map((d) => d.name)}
        onActorChange={(next) => update({ actor: next }, { resetPage: true })}
        onDeploymentChange={(next) => update({ deployment: next }, { resetPage: true })}
        onDaysChange={(next) =>
          update({ days: next === '7' ? undefined : next }, { resetPage: true })
        }
        onPageChange={(next) => update({ page: next })}
        onOpen={(event) => openSheet(`audit:${event.id}`)}
        onExport={() => {
          const name = auditFilename(new Date())
          downloadCsv(auditCsv(filtered), name)
          toast(`${name} downloaded`)
        }}
      />
    </QueryGate>
  )
}
