import { useState } from 'react'
import type { Schemas } from '@/api/api.client'
import {
  useGetPlatformReleases,
  useMoveRelease,
  usePublishRelease,
  useWidenRollout,
} from '@/api/release.api'
import { PageReleases } from '../ui/page-releases'

export default function PageReleasesFeature() {
  const [kind, setKind] = useState<Schemas.DeploymentKind>('ferriskey')
  const releases = useGetPlatformReleases(kind)
  const move = useMoveRelease()
  const publish = usePublishRelease()
  const widen = useWidenRollout()

  return (
    <PageReleases
      kind={kind}
      onKindChange={setKind}
      releases={releases.data ?? []}
      isLoading={releases.isLoading}
      onMove={(version, status) => move.mutate({ kind, version, status })}
      isMoving={move.isPending}
      onPublish={(request) => publish.mutate({ kind, release: request })}
      isPublishing={publish.isPending}
      onOfferToEveryone={(version) => widen.mutate({ kind, version })}
      isWidening={widen.isPending}
    />
  )
}
