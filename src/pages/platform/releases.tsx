import { useState } from 'react'
import type { Schemas } from '@/api/api.client'
import { PageReleases } from '@/domain/releases/pages/ui/page-releases'
import { moveRelease, publishRelease, usePlatform, widenRollout } from './platform-store'

export function PlatformReleasesPage() {
  const [kind, setKind] = useState<Schemas.DeploymentKind>('ferriskey')
  const { releases } = usePlatform()

  return (
    <PageReleases
      kind={kind}
      onKindChange={setKind}
      releases={releases[kind]}
      isLoading={false}
      onMove={(version, status) => moveRelease(kind, version, status)}
      isMoving={false}
      onPublish={(request) => publishRelease(kind, request)}
      isPublishing={false}
      onOfferToEveryone={(version) => widenRollout(kind, version)}
      isWidening={false}
    />
  )
}
