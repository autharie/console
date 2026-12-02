import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import type { Schemas } from '@/api/api.client'
import { DEPLOYMENTS } from '@/data/fixtures'
import { organisationPath } from '@/data/ids'
import { backupsFor } from '@/data/observability/backups'
import { deploymentFor } from '@/data/observability/deployment'
import { PageBackups } from '@/domain/backups/pages/ui/page-backups'
import type { ScheduleRequest } from '@/domain/backups/schedule'

/** How long the platform would plausibly take, so a button can show its spinner. */
const PRETEND_MS = 900

function scheduleFrom(
  request: ScheduleRequest,
  current: Schemas.BackupSchedule
): Schemas.BackupSchedule {
  return {
    ...current,
    cadence:
      request.every === 'weekly'
        ? { every: 'weekly', at: request.at, day: request.day ?? 'Sun' }
        : { every: 'daily', at: request.at },
    retention: { keep_last: request.keep_last, keep_for_days: request.keep_for_days },
    enabled: request.enabled,
    updated_at: new Date().toISOString(),
  }
}

function BackupsScreen({ deploymentId }: { deploymentId: string | undefined }) {
  const navigate = useNavigate()
  const base = deploymentFor(deploymentId)

  const [openedAt] = useState(() => Date.now())
  const fixture = useMemo(() => backupsFor(base.id, openedAt), [base.id, openedAt])
  const [schedule, setSchedule] = useState(fixture.schedule)

  const deployment: Schemas.Deployment = {
    ...base,
    last_verified_restore_at: fixture.lastVerifiedRestoreAt,
    last_restore_drill_seconds: fixture.lastRestoreDrillSeconds,
  }

  const [saving, setSaving] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const [cuttingOver, setCuttingOver] = useState(false)
  // Bumped after a cutover to close its dialog and clear the choice, as leaving the page would.
  const [round, setRound] = useState(0)

  const timers = useRef<number[]>([])
  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((timer) => window.clearTimeout(timer))
  }, [])
  const later = (action: () => void) => {
    timers.current.push(window.setTimeout(action, PRETEND_MS))
  }

  return (
    <PageBackups
      key={round}
      deployment={deployment}
      deployments={DEPLOYMENTS}
      backups={fixture.backups}
      schedule={schedule}
      isLoading={false}
      isSaving={saving}
      mayManage
      onSave={(request) => {
        if (saving) return
        setSaving(true)
        later(() => {
          setSchedule((current) => scheduleFrom(request, current))
          setSaving(false)
        })
      }}
      isRestoring={restoring}
      onRestore={() => {
        if (restoring) return
        setRestoring(true)
        // The console lands on the recovery it just provisioned. There is none
        // here, so the deployments list is the nearest place to go.
        later(() => navigate({ to: organisationPath('/deployments') }))
      }}
      isCuttingOver={cuttingOver}
      onCutover={() => {
        if (cuttingOver) return
        setCuttingOver(true)
        later(() => {
          setCuttingOver(false)
          setRound((previous) => previous + 1)
        })
      }}
    />
  )
}

export function BackupsPage() {
  const { deploymentId } = useParams({ strict: false }) as { deploymentId?: string }

  // One state per deployment, so each keeps its own schedule while the page is open.
  return <BackupsScreen key={deploymentId} deploymentId={deploymentId} />
}
