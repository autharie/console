import { useState } from 'react'

import {
  apiMessage,
  useBackups,
  useBackupSchedule,
  useCutover,
  useDeployment,
  useDeploymentDetail,
  useDumps,
  useRecoveries,
  useRestoreDump,
  useSnapshotRequests,
  useTakeSnapshot,
} from '@/api/deployment.api'
import { paginate } from '@/components/mockup'
import { confirmDialog, toast } from '@/components/mockup/layer'

import {
  lastSnapshotText,
  recoveriesOf,
  restoreTestText,
  scheduleOf,
  snapshotRows,
} from '../../adapters/backups'
import {
  dumpDateLabel,
  dumpRestoreConfirm,
  dumpRows,
  restoreBlockedReason,
  restoreStatusLine,
  sectionsOf,
} from '../../adapters/dumps'
import { omitDefault, type BackupsSearch } from '../../search'
import { BackupsView } from '../ui/backups-view'
import { DumpsView } from '../ui/dumps-view'
import { DeploymentHeaderFeature } from './deployment-header-feature'
import { cutoverConfirm } from './lifecycle'
import { firstProblem } from './first-problem'
import { useSheetFromUrl } from './use-sheet-from-url'

type Props = {
  orgId: string
  deploymentId: string
  search: BackupsSearch
  onSearch: (patch: Partial<BackupsSearch>) => void
}

export function BackupsFeature({ orgId, deploymentId, search, onSearch }: Props) {
  const deployment = useDeployment(deploymentId)
  const detail = useDeploymentDetail(deploymentId)
  const schedule = useBackupSchedule(deploymentId)
  const backups = useBackups(deploymentId)
  const requests = useSnapshotRequests(deploymentId).data ?? []
  const recoveryList = useRecoveries(orgId)
  const takeSnapshot = useTakeSnapshot(deploymentId)
  const cutover = useCutover(deploymentId)
  const freeDump = sectionsOf(detail.data?.view.offer) === 'dumps'
  const dumps = useDumps(deploymentId, freeDump)
  const restoreDump = useRestoreDump(deploymentId)
  const [recovery, setRecovery] = useState<string | null>(null)
  useSheetFromUrl(search.sheet)

  const header = (
    <DeploymentHeaderFeature
      orgId={orgId}
      deploymentId={deploymentId}
      onUpgrade={() => onSearch({ sheet: 'upgrade' })}
    />
  )
  if (freeDump) {
    const dumpProblem = firstProblem(detail, dumps)
    if (dumpProblem || !detail.data || !dumps.data) {
      return (
        <>
          {header}
          {dumpProblem}
        </>
      )
    }
    const name = deployment?.name ?? detail.data.view.name
    const latest = dumps.data.restore ?? null
    const blockedReason = restoreBlockedReason(detail.data.view.status, latest)
    return (
      <DumpsView
        header={header}
        rows={dumpRows(dumps.data.data)}
        status={restoreStatusLine(latest, Date.now())}
        blockedReason={blockedReason}
        onRestore={(dump) =>
          confirmDialog(
            dumpRestoreConfirm(name, dump.name, () =>
              restoreDump.mutate(
                { dump: dump.name },
                {
                  onSuccess: () => toast(`Restoring the dump of ${dumpDateLabel(dump.name)}`),
                  onError: (error) => toast(apiMessage(error)),
                }
              )
            )
          )
        }
      />
    )
  }
  const problem = firstProblem(detail, schedule, backups, recoveryList)
  if (problem || !detail.data || !schedule.data || !backups.data) {
    return (
      <>
        {header}
        {problem}
      </>
    )
  }

  const view = detail.data.view
  const pending = requests[requests.length - 1] ?? null
  const snapshots = snapshotRows(backups.data, requests, pending)
  const pageSize = search.pageSize ?? 10
  const { rows, total } = paginate(snapshots, search.page ?? 1, pageSize)
  const recoveries = recoveriesOf(recoveryList.data ?? [], backups.data)

  const snapshot = () =>
    takeSnapshot.mutate(undefined, {
      onSuccess: () => toast('Snapshot started'),
      onError: (error) => toast(apiMessage(error)),
    })

  const startCutover = () => {
    const chosen = recoveries.find((r) => r.id === recovery) ?? recoveries[0]
    if (!chosen) return
    confirmDialog(
      cutoverConfirm(deployment?.name ?? view.name, chosen, () =>
        cutover.mutate(
          { promotedId: chosen.id },
          {
            onSuccess: () => toast(`Traffic moves to ${chosen.name} within a minute`),
            onError: (error) => toast(apiMessage(error)),
          }
        )
      )
    )
  }

  return (
    <BackupsView
      header={header}
      deploymentName={deployment?.name ?? view.name}
      schedule={scheduleOf(schedule.data)}
      lastSnapshot={lastSnapshotText(backups.data)}
      lastRestoreTest={restoreTestText(
        view.last_verified_restore_at,
        view.last_restore_drill_seconds
      )}
      snapshots={rows}
      total={total}
      page={search.page ?? 1}
      pageSize={pageSize}
      recoveries={recoveries}
      recovery={recovery}
      onRecovery={setRecovery}
      onEditSchedule={() => onSearch({ sheet: 'schedule' })}
      onSnapshot={snapshot}
      onRestore={(s) => onSearch({ sheet: `restore:${s.id}` })}
      onCutover={startCutover}
      onPage={(page) => onSearch({ page: page === 1 ? undefined : page })}
      onPageSize={(size) => onSearch({ pageSize: omitDefault(size, 10), page: undefined })}
    />
  )
}
