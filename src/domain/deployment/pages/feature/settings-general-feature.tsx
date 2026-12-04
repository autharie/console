import { useState } from 'react'

import { apiMessage, useDeploymentDetail, useMockSlice, useSaveGeneral } from '@/api/deployment.api'
import { toast } from '@/components/mockup/layer'
import { refOf } from '@/domain/shared/ref'

import { generalOf } from '../../adapters/deployment-state'
import { windowOptions } from '../../adapters/upgrade'
import type { GeneralSettings } from '../../types'
import { SettingsGeneralView } from '../ui/settings-general-view'
import { firstProblem } from './first-problem'

const KEYS: Array<keyof GeneralSettings> = ['name', 'description', 'window']

export function SettingsGeneralFeature({ deploymentId }: { deploymentId: string }) {
  const detail = useDeploymentDetail(deploymentId)
  const slice = useMockSlice(deploymentId)
  const save = useSaveGeneral(deploymentId)
  const [edited, setEdited] = useState<GeneralSettings | null>(null)

  const problem = firstProblem(detail, slice)
  if (problem || !detail.data || !slice.data) return problem

  const view = detail.data.view
  const saved = generalOf(view, slice.data.description, slice.data.window)
  const draft = edited ?? saved
  const changes = KEYS.filter((k) => draft[k] !== saved[k]).length

  return (
    <SettingsGeneralView
      identifiers={{
        id: refOf('dep', deploymentId),
        namespace: view.namespace,
        created: new Date(view.created_at).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
      }}
      draft={draft}
      changes={changes}
      windows={windowOptions(view.maintenance_window)}
      onChange={(patch) => setEdited({ ...draft, ...patch })}
      onReset={() => setEdited(null)}
      onSave={() =>
        save.mutate(
          { saved, draft },
          {
            onSuccess: () => {
              setEdited(null)
              toast('Changes saved')
            },
            onError: (error) => toast(apiMessage(error)),
          }
        )
      }
      onCopied={() => toast('Copied')}
    />
  )
}
