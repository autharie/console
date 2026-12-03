import { useState } from 'react'

import {
  apiMessage,
  useActiveUsers,
  useDeployment,
  useDeploymentDetail,
  useReleaseAvailability,
  useSetToggle,
  useUpgradeInFlight,
  useVersionHistory,
} from '@/api/deployment.api'
import { useMembers, useRealms, useRecordExitSurvey } from '@/api/shared.api'
import { openDialog, toast } from '@/components/mockup/layer'
import { paginate } from '@/components/mockup'
import { fmt } from '@/lib/seeded'

import { dayLabel } from '../../adapters/backups'
import { gibibytes, offerLabel, vcpus } from '../../adapters/offer'
import { isStopped } from '../../adapters/status'
import { nextRelease, togglesOf } from '../../adapters/upgrade'
import { USED_CPU, USED_MEMORY_GIB, USED_STORAGE_GIB } from '../../data/settings'
import { omitDefault, type PageSearch, type SheetSearch } from '../../search'
import {
  SettingsDangerView,
  SettingsResourcesView,
  SettingsVersionView,
} from '../ui/settings-misc-views'
import { DeleteSurveyDialog } from './delete-survey'
import { confirmPause, resumeDeployment, useDeleteDeployment } from './lifecycle'
import { firstProblem } from './first-problem'
import { ErrorState } from './query-state'
import { useSheetFromUrl } from './use-sheet-from-url'

type SheetProps = {
  deploymentId: string
  search: SheetSearch & PageSearch
  onSearch: (patch: Partial<SheetSearch & PageSearch>) => void
}

export function SettingsResourcesFeature({ deploymentId, search, onSearch }: SheetProps) {
  const detail = useDeploymentDetail(deploymentId)
  useSheetFromUrl(search.sheet)
  const problem = firstProblem(detail)
  if (problem || !detail.data) return problem
  const { resources, topology, offer, dataplane_id: plane } = detail.data.view
  const cpu = vcpus(resources)
  const memory = gibibytes(resources)
  const replicas = topology.replicas
  return (
    <SettingsResourcesView
      offer={offerLabel(offer)}
      dataPlane={plane ? plane.slice(0, 8) : '—'}
      onChangeOffer={() => onSearch({ sheet: 'offers' })}
      meters={[
        { label: 'CPU', value: USED_CPU, max: cpu, text: `${USED_CPU} of ${cpu} vCPU used` },
        {
          label: 'Memory',
          value: USED_MEMORY_GIB,
          max: memory,
          text: `${USED_MEMORY_GIB} of ${memory} GiB used`,
        },
        {
          label: 'Database storage',
          value: USED_STORAGE_GIB,
          max: resources.storage_gib,
          text: `${USED_STORAGE_GIB} of ${resources.storage_gib} GiB used`,
        },
        {
          label: 'Replicas',
          value: replicas,
          max: replicas,
          text: replicas > 1 ? `${replicas} of ${replicas} (high availability)` : '1 of 1',
        },
      ]}
    />
  )
}

export function SettingsVersionFeature({ deploymentId, search, onSearch }: SheetProps) {
  const detail = useDeploymentDetail(deploymentId)
  const releases = useReleaseAvailability(deploymentId)
  const members = useMembers().data
  const history = useVersionHistory(
    deploymentId,
    (userId) => members?.find((m) => m.userId === userId)?.name
  )
  const setToggle = useSetToggle(deploymentId)
  useUpgradeInFlight(deploymentId)
  useSheetFromUrl(search.sheet)
  const problem = firstProblem(detail, releases, history)
  if (problem || !detail.data || !releases.data || !history.data) return problem
  const view = detail.data.view
  const toggles = togglesOf(view.auto_upgrade)
  const pageSize = search.pageSize ?? 10
  const { rows, total } = paginate(history.data, search.page ?? 1, pageSize)
  const current = releases.data.find((r) => r.id.version === view.version)
  const next = nextRelease(releases.data, view.version)
  const toggle = (key: 'auto' | 'minor', on: boolean) =>
    setToggle.mutate({ key, on }, { onError: (error) => toast(apiMessage(error)) })
  return (
    <SettingsVersionView
      current={view.version}
      released={current ? dayLabel(current.created_at) : null}
      nextVersion={next?.version ?? null}
      auto={toggles.auto}
      minor={toggles.minor}
      history={rows}
      total={total}
      page={search.page ?? 1}
      pageSize={pageSize}
      onUpgrade={() => onSearch({ sheet: 'upgrade' })}
      onAuto={(on) => toggle('auto', on)}
      onMinor={(on) => toggle('minor', on)}
      onPage={(page) => onSearch({ page: page === 1 ? undefined : page })}
      onPageSize={(size) => onSearch({ pageSize: omitDefault(size, 10), page: undefined })}
    />
  )
}

export function SettingsDangerFeature({ deploymentId }: { deploymentId: string }) {
  const deployment = useDeployment(deploymentId)
  const detail = useDeploymentDetail(deploymentId)
  const realms = useRealms().data
  const active = useActiveUsers(deploymentId, 43_200)
  const recordSurvey = useRecordExitSurvey()
  const deleteDeployment = useDeleteDeployment()
  const [typed, setTyped] = useState('')
  if (detail.error) return <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />
  if (!deployment || !detail.data) return firstProblem(detail)
  const name = deployment.name
  const realmCount = (realms ?? []).filter((r) => r.deploymentId === deploymentId).length
  const users = active.data === null || active.data === undefined ? 'its' : `${fmt(active.data)}`
  return (
    <SettingsDangerView
      name={name}
      paused={isStopped(detail.data.view.status)}
      typed={typed}
      onTyped={setTyped}
      summary={`Deletes ${name}, its ${realmCount} realms, ${users} users and all backups. Applications using it stop working immediately.`}
      onPause={() => confirmPause(deploymentId)}
      onResume={() => resumeDeployment(deploymentId)}
      onDelete={() =>
        openDialog(
          <DeleteSurveyDialog
            name={name}
            onDelete={(answers) => {
              recordSurvey.mutate({ deployment: name, ...answers })
              setTyped('')
              deleteDeployment(deploymentId)
            }}
          />
        )
      }
    />
  )
}
