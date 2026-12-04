import type { Schemas } from '@/api/api.client'
import { platformActions } from '@/api/platform.api'
import { confirmByKey, toast } from '@/components/mockup/layer'
import { attempt } from '../../notify'
import { STATUS_LABELS } from '../../releases/status'
import type { Release } from '../../types'

export const moveRelease = (
  kind: Schemas.DeploymentKind,
  release: Release,
  status: Schemas.ReleaseStatus
) => {
  if (status === 'withdrawn') {
    confirmByKey(`move:${kind}:${release.version}:${status}`)
    return
  }
  void attempt(async () => {
    await platformActions.moveRelease(kind, release.version, status)
    toast(`${release.version} is now ${STATUS_LABELS[status].toLowerCase()}`)
  })
}

export const offerRelease = (kind: Schemas.DeploymentKind, release: Release) =>
  confirmByKey(`offer:${kind}:${release.version}`)
