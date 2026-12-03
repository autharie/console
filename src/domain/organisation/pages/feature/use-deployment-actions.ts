import { useCallback } from 'react'

import { useRetryDeployment } from '@/api/organisation.api'
import { confirmByKey, openSheetByKey, toast, type MenuEntry } from '@/components/mockup/layer'
import { deploymentPath, go } from '@/lib/nav'
import type { Deployment } from '@/domain/shared/types'

export function useDeploymentActions(orgId: string) {
  const retry = useRetryDeployment()

  const open = useCallback(
    (d: Deployment) => {
      if (d.failure) toast(d.failure)
      else go(deploymentPath(orgId, d.id, 'overview'))
    },
    [orgId]
  )

  const retryDeployment = useCallback(
    (d: Deployment) =>
      retry.mutate(d.id, { onSuccess: () => toast('Retrying with storage class "standard"') }),
    [retry]
  )

  const menuFor = useCallback(
    (d: Deployment): MenuEntry[] => [
      { label: 'Open', onSelect: () => open(d) },
      { label: 'Upgrade to 0.9.2…', onSelect: () => openSheetByKey(`upgrade:${d.id}`) },
      { label: 'Restart…', onSelect: () => confirmByKey(`restart:${d.id}`) },
      null,
      {
        label: 'View logs',
        onSelect: () => go(deploymentPath(orgId, d.id, 'observability/logs')),
      },
      { label: 'Settings', onSelect: () => go(deploymentPath(orgId, d.id, 'settings/general')) },
      null,
      {
        label: 'Delete…',
        danger: true,
        onSelect: () => go(deploymentPath(orgId, d.id, 'settings/danger')),
      },
    ],
    [orgId, open]
  )

  const upgrade = useCallback((id: string) => openSheetByKey(`upgrade:${id}`), [])
  const contactSupport = useCallback(() => openSheetByKey('support'), [])

  return { open, retryDeployment, menuFor, upgrade, contactSupport }
}
