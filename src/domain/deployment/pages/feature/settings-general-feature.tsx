import { useState } from 'react'

import {
  apiMessage,
  useDeploymentDetail,
  useIssueGrant,
  useMockSlice,
  useSaveGeneral,
} from '@/api/deployment.api'
import { confirmDialog, toast } from '@/components/mockup/layer'
import { refOf } from '@/domain/shared/ref'

import { REPLACE_WARNING } from '../../adapters/admin-access'
import { generalOf } from '../../adapters/deployment-state'
import { windowOptions } from '../../adapters/upgrade'
import type { GeneralSettings } from '../../types'
import { SettingsGeneralView } from '../ui/settings-general-view'
import { showAdminAccess } from './admin-access'
import { firstProblem } from './first-problem'

const KEYS: Array<keyof GeneralSettings> = ['name', 'description', 'window']

export function SettingsGeneralFeature({ deploymentId }: { deploymentId: string }) {
  const detail = useDeploymentDetail(deploymentId)
  const slice = useMockSlice(deploymentId)
  const save = useSaveGeneral(deploymentId)
  const issue = useIssueGrant(deploymentId)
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
      issuing={issue.isPending}
      onIssueAdminAccess={() =>
        confirmDialog({
          title: 'Generate admin access',
          body: REPLACE_WARNING,
          confirmLabel: 'Confirm',
          onConfirm: () => {
            if (issue.isPending) return
            issue.mutate(
              { who: 'You' },
              {
                onSuccess: (access) =>
                  showAdminAccess('Admin access issued', access, view.hostname ?? undefined),
                onError: (error) => toast(apiMessage(error)),
              }
            )
          },
        })
      }
    />
  )
}
