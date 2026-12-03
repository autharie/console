import { useCallback } from 'react'

import { useLatestRelease } from '@/api/organisation.api'
import { confirmByKey, openSheetByKey, toast, type MenuEntry } from '@/components/mockup/layer'
import { deploymentPath, go } from '@/lib/nav'
import type { Deployment } from '@/domain/shared/types'

import { isOutdated } from '../../lib/org-math'

export function useDeploymentActions(orgId: string) {
  const latest = useLatestRelease().data ?? null

  const open = useCallback(
    (d: Deployment) => {
      if (d.failure) toast(d.failure)
      else go(deploymentPath(orgId, d.id, 'overview'))
    },
    [orgId]
  )

  const retryDeployment = useCallback(
    () => toast('Retry is not available yet for this deployment'),
    []
  )

  const menuFor = useCallback(
    (d: Deployment): MenuEntry[] => [
      { label: 'Open', onSelect: () => open(d) },
      ...(isOutdated(d, latest)
        ? [{ label: `Upgrade to ${latest}…`, onSelect: () => openSheetByKey(`upgrade:${d.id}`) }]
        : []),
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
    [orgId, open, latest]
  )

  const upgrade = useCallback((id: string) => openSheetByKey(`upgrade:${id}`), [])
  const contactSupport = useCallback(() => openSheetByKey('support'), [])

  return { open, retryDeployment, menuFor, upgrade, contactSupport, latestVersion: latest }
}
