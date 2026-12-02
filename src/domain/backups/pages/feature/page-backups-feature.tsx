import { useState } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import {
  useCutoverDeployment,
  useGetBackups,
  useRestoreBackup,
  useSaveBackupSchedule,
} from '@/api/backup.api'
import { useGetDeployments } from '@/api/deployment.api'
import { organisationPath } from '@/data/ids'
import { PageBackups } from '../ui/page-backups'

export default function PageBackupsFeature() {
  const { deploymentId } = useParams({ strict: false }) as { deploymentId?: string }
  const navigate = useNavigate()
  const deployments = useGetDeployments()
  const base = deployments.data?.find((entry) => entry.id === deploymentId) ?? deployments.data?.[0]

  const [openedAt] = useState(() => Date.now())
  const backups = useGetBackups(base?.id, openedAt)
  const save = useSaveBackupSchedule(base?.id, openedAt)
  const restore = useRestoreBackup()
  const cutover = useCutoverDeployment()
  const [round, setRound] = useState(0)

  const fixture = backups.data
  const deployment = base && {
    ...base,
    last_verified_restore_at: fixture?.lastVerifiedRestoreAt ?? null,
    last_restore_drill_seconds: fixture?.lastRestoreDrillSeconds ?? null,
  }

  return (
    <PageBackups
      key={`${base?.id}-${round}`}
      deployment={deployment}
      deployments={deployments.data}
      backups={fixture?.backups}
      schedule={fixture?.schedule}
      isLoading={deployments.isLoading || backups.isLoading}
      isSaving={save.isPending}
      mayManage
      onSave={(request) => {
        if (!save.isPending) save.mutate(request)
      }}
      isRestoring={restore.isPending}
      onRestore={() => {
        if (restore.isPending) return
        restore.mutate(undefined, {
          onSuccess: () => navigate({ to: organisationPath('/deployments') }),
        })
      }}
      isCuttingOver={cutover.isPending}
      onCutover={() => {
        if (cutover.isPending) return
        cutover.mutate(undefined, { onSuccess: () => setRound((previous) => previous + 1) })
      }}
    />
  )
}
