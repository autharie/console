import { useState } from 'react'
import type { Schemas } from '@/api/api.client'
import { ClusterPanel } from '@/domain/cloud-providers/pages/ui/cluster-panel'
import { REGIONS } from '@/domain/cloud-providers/distribution'
import { describeEstimate } from '@/domain/cloud-providers/estimate'
import {
  applyMode,
  setMaxNodes,
  setMinNodes,
  toProfileRequest,
  type ProfileDraft,
} from '@/domain/cloud-providers/profile'
import { canApply, draftFromProfile } from '@/domain/cloud-providers/resize'
import { PROVIDER_OFFERS, estimateOf } from '@/data/cluster'

export function ClusterPanelPage({ profile: initial }: { profile: Schemas.ClusterProfile }) {
  const regions = REGIONS.scaleway
  const [profile, setProfile] = useState(initial)
  const [region, setRegion] = useState(regions[0])
  const [draft, setDraft] = useState<ProfileDraft>(() => draftFromProfile(initial))
  const [applied, setApplied] = useState<Schemas.ClusterProfile>()

  const applicable = canApply(draft, profile, PROVIDER_OFFERS)

  const apply = () => {
    const request = toProfileRequest(draft)
    const next: Schemas.ClusterProfile = {
      control_plane:
        PROVIDER_OFFERS.control_planes.find((offer) => offer.id === request.control_plane_id) ??
        profile.control_plane,
      mode: request.mode,
      node_type: request.node_type,
      min_nodes: request.min_nodes,
      max_nodes: request.max_nodes,
      replication: request.replication,
    }
    setProfile(next)
    setApplied(next)
    setDraft(draftFromProfile(next))
  }

  return (
    <ClusterPanel
      profile={profile}
      regions={regions}
      region={region}
      onRegion={setRegion}
      offers={PROVIDER_OFFERS}
      offersLoading={false}
      draft={draft}
      onMode={(mode) => setDraft((current) => applyMode(current, mode, PROVIDER_OFFERS))}
      onControlPlane={(id) => setDraft((current) => ({ ...current, controlPlaneId: id }))}
      onMinNodes={(value) => setDraft((current) => setMinNodes(current, value))}
      onMaxNodes={(value) => setDraft((current) => setMaxNodes(current, value))}
      estimate={{
        loading: false,
        text: applicable ? describeEstimate(estimateOf(draft, PROVIDER_OFFERS)) : undefined,
      }}
      canApply={applicable}
      applying={false}
      applied={applied}
      onApply={apply}
    />
  )
}
