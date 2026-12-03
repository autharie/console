import { useState } from 'react'

import { useDeployment, useDeploymentState, useSetToggle } from '@/api/deployment.api'
import { useRecordExitSurvey } from '@/api/shared.api'
import { openDialog } from '@/components/mockup/layer'
import { paginate } from '@/components/mockup'
import { fmt } from '@/lib/seeded'

import { OFFER_SIZING, VERSION_HISTORY } from '../../data/settings'
import { omitDefault, type SheetSearch, type PageSearch } from '../../search'
import {
  SettingsDangerView,
  SettingsResourcesView,
  SettingsVersionView,
} from '../ui/settings-misc-views'
import { DeleteSurveyDialog } from './delete-survey'
import { confirmPause, deleteDeployment, resumeDeployment } from './lifecycle'
import { useSheetFromUrl } from './use-sheet-from-url'

type SheetProps = {
  deploymentId: string
  search: SheetSearch & PageSearch
  onSearch: (patch: Partial<SheetSearch & PageSearch>) => void
}

export function SettingsResourcesFeature({ deploymentId, search, onSearch }: SheetProps) {
  const deployment = useDeployment(deploymentId)
  const offer = useDeploymentState(deploymentId).data?.offer ?? 'Business'
  useSheetFromUrl(search.sheet)
  const [cpu, memory, database, replicas] = OFFER_SIZING[offer] ?? [2, 4, 20, 2]
  return (
    <SettingsResourcesView
      offer={offer}
      dataPlane={deployment?.dataPlane ?? ''}
      onChangeOffer={() => onSearch({ sheet: 'offers' })}
      meters={[
        { label: 'CPU', value: 0.9, max: cpu, text: `0.9 of ${cpu} vCPU used` },
        { label: 'Memory', value: 2.6, max: memory, text: `2.6 of ${memory} GiB used` },
        {
          label: 'Database storage',
          value: 7.1,
          max: database,
          text: `7.1 of ${database} GiB used`,
        },
        {
          label: 'Replicas',
          value: replicas,
          max: replicas,
          text: replicas === 2 ? '2 of 2 (high availability)' : '1 of 1',
        },
      ]}
    />
  )
}

export function SettingsVersionFeature({ deploymentId, search, onSearch }: SheetProps) {
  const deployment = useDeployment(deploymentId)
  const state = useDeploymentState(deploymentId).data
  const setToggle = useSetToggle(deploymentId)
  useSheetFromUrl(search.sheet)
  if (!state) return null
  const pageSize = search.pageSize ?? 10
  const { rows, total } = paginate(VERSION_HISTORY, search.page ?? 1, pageSize)
  return (
    <SettingsVersionView
      current={deployment?.version ?? ''}
      auto={state.toggles.auto}
      minor={state.toggles.minor}
      history={rows}
      total={total}
      page={search.page ?? 1}
      pageSize={pageSize}
      onUpgrade={() => onSearch({ sheet: 'upgrade' })}
      onAuto={(on) => setToggle.mutate({ key: 'auto', on })}
      onMinor={(on) => setToggle.mutate({ key: 'minor', on })}
      onPage={(page) => onSearch({ page: page === 1 ? undefined : page })}
      onPageSize={(size) => onSearch({ pageSize: omitDefault(size, 10), page: undefined })}
    />
  )
}

export function SettingsDangerFeature({ deploymentId }: { deploymentId: string }) {
  const deployment = useDeployment(deploymentId)
  const recordSurvey = useRecordExitSurvey()
  const [typed, setTyped] = useState('')
  if (!deployment) return null
  const name = deployment.name
  return (
    <SettingsDangerView
      name={name}
      paused={deployment.label === 'Paused'}
      typed={typed}
      onTyped={setTyped}
      summary={`Deletes ${name}, its ${deployment.realms} realms, ${fmt(deployment.mau)} users and all backups. Applications using it stop working immediately.`}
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
