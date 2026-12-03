import {
  useDeployment,
  useDeploymentState,
  useSetToggle,
  useTakeSnapshot,
  useVerifySnapshot,
} from '@/api/deployment.api'
import { toast } from '@/components/mockup/layer'
import { paginate } from '@/components/mockup'

import { omitDefault, type BackupsSearch } from '../../search'
import { BackupsView } from '../ui/backups-view'
import { DeploymentHeaderFeature } from './deployment-header-feature'
import { cutoverOptions } from './lifecycle'
import { confirmDialog } from '@/components/mockup/layer'
import { useSheetFromUrl } from './use-sheet-from-url'

type Props = {
  orgId: string
  deploymentId: string
  search: BackupsSearch
  onSearch: (patch: Partial<BackupsSearch>) => void
}

export function BackupsFeature({ orgId, deploymentId, search, onSearch }: Props) {
  const deployment = useDeployment(deploymentId)
  const state = useDeploymentState(deploymentId).data
  const setToggle = useSetToggle(deploymentId)
  const takeSnapshot = useTakeSnapshot(deploymentId)
  const verify = useVerifySnapshot(deploymentId)
  useSheetFromUrl(search.sheet)

  if (!state) return null

  const pageSize = search.pageSize ?? 10
  const { rows, total } = paginate(state.snapshots, search.page ?? 1, pageSize)

  const snapshot = () =>
    takeSnapshot.mutate(undefined, {
      onSuccess: (created) => {
        toast('Snapshot started')
        setTimeout(() => {
          verify.mutate(created.id)
          toast('Snapshot of 09:56 verified')
        }, 4000)
      },
    })

  return (
    <BackupsView
      header={
        <DeploymentHeaderFeature
          orgId={orgId}
          deploymentId={deploymentId}
          onUpgrade={() => onSearch({ sheet: 'upgrade' })}
        />
      }
      deploymentName={deployment?.name ?? ''}
      schedule={state.schedule}
      extcopy={state.toggles.extcopy}
      snapshots={rows}
      total={total}
      page={search.page ?? 1}
      pageSize={pageSize}
      restored={state.restored}
      onEditSchedule={() => onSearch({ sheet: 'schedule' })}
      onSnapshot={snapshot}
      onToggleCopy={(on) => setToggle.mutate({ key: 'extcopy', on })}
      onTestCopy={() => toast('Write test passed, copy turned on')}
      onRestore={(s) => onSearch({ sheet: `restore:${s.name}` })}
      onCutover={() => {
        const options = cutoverOptions(deploymentId)
        if (options) confirmDialog(options)
      }}
      onPage={(page) => onSearch({ page: page === 1 ? undefined : page })}
      onPageSize={(size) => onSearch({ pageSize: omitDefault(size, 10), page: undefined })}
    />
  )
}
