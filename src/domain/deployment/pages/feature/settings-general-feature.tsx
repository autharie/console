import { useState } from 'react'

import { useDeploymentState, useSaveGeneral } from '@/api/deployment.api'
import { toast } from '@/components/mockup/layer'

import type { GeneralSettings } from '../../types'
import { SettingsGeneralView } from '../ui/settings-general-view'

const KEYS: Array<keyof GeneralSettings> = ['name', 'description', 'window']

export function SettingsGeneralFeature({ deploymentId }: { deploymentId: string }) {
  const saved = useDeploymentState(deploymentId).data?.saved
  const save = useSaveGeneral(deploymentId)
  const [edited, setEdited] = useState<GeneralSettings | null>(null)

  if (!saved) return null

  const draft = edited ?? saved
  const changes = KEYS.filter((k) => draft[k] !== saved[k]).length

  return (
    <SettingsGeneralView
      draft={draft}
      changes={changes}
      onChange={(patch) => setEdited({ ...draft, ...patch })}
      onReset={() => setEdited(null)}
      onSave={() =>
        save.mutate(draft, {
          onSuccess: () => {
            setEdited(null)
            toast('Changes saved')
          },
        })
      }
      onCopied={() => toast('Copied')}
    />
  )
}
