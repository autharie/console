import { useState } from 'react'

import { apiMessage, useDeploymentDetail, useSaveGeneral } from '@/api/deployment.api'
import { toast } from '@/components/mockup/layer'
import { refOf } from '@/domain/shared/ref'

import { SettingsGeneralView } from '../ui/settings-general-view'
import { firstProblem } from './first-problem'

export function SettingsGeneralFeature({ deploymentId }: { deploymentId: string }) {
  const detail = useDeploymentDetail(deploymentId)
  const save = useSaveGeneral(deploymentId)
  const [edited, setEdited] = useState<string | null>(null)

  const problem = firstProblem(detail)
  if (problem || !detail.data) return problem

  const view = detail.data.view
  const saved = view.name
  const name = edited ?? saved
  const changes = name !== saved ? 1 : 0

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
      name={name}
      changes={changes}
      onChange={setEdited}
      onReset={() => setEdited(null)}
      onSave={() =>
        save.mutate(
          { name },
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
