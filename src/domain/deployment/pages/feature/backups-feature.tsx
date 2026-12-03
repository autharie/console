import { useState } from 'react'

import {
  apiMessage,
  useBackups,
  useBackupSchedule,
  useCutover,
  useDeployment,
  useDeploymentDetail,
  useMockSlice,
  useRecoveries,
  useSetToggle,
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
import { omitDefault, type BackupsSearch } from '../../search'
import { BackupsView } from '../ui/backups-view'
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
  const slice = useMockSlice(deploymentId)
  const setToggle = useSetToggle(deploymentId)
  const takeSnapshot = useTakeSnapshot(deploymentId)
  const cutover = useCutover(deploymentId)
  const [recovery, setRecovery] = useState<string | null>(null)
  useSheetFromUrl(search.sheet)

  const header = (
    <DeploymentHeaderFeature
      orgId={orgId}
      deploymentId={deploymentId}
      onUpgrade={() => onSearch({ sheet: 'upgrade' })}
    />
  )
  const problem = firstProblem(detail, schedule, backups, recoveryList, slice)
  if (problem || !detail.data || !schedule.data || !backups.data || !slice.data) {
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
      extcopy={slice.data.extcopy}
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
      onToggleCopy={(on) => setToggle.mutate({ key: 'extcopy', on })}
      onTestCopy={() => toast('Copy to your own bucket is not available yet')}
      onRestore={(s) => onSearch({ sheet: `restore:${s.id}` })}
      onCutover={startCutover}
      onPage={(page) => onSearch({ page: page === 1 ? undefined : page })}
      onPageSize={(size) => onSearch({ pageSize: omitDefault(size, 10), page: undefined })}
    />
  )
}
