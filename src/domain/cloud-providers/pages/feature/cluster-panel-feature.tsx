import { useState } from 'react'
import type { Schemas } from '@/api/api.client'
import { useGetProviderOffers } from '@/api/cloud-provider.api'
import { useResizeCluster } from '@/api/deployment.api'
import { REGIONS } from '../../distribution'
import { describeEstimate } from '../../estimate'
import {
  applyMode,
  setMaxNodes,
  setMinNodes,
  toProfileRequest,
  type ProfileDraft,
} from '../../profile'
import { canApply, draftFromProfile } from '../../resize'
import { estimateOf } from '@/data/cluster'
import { ClusterPanel } from '../ui/cluster-panel'

interface Props {
  deploymentId: string
  profile: Schemas.ClusterProfile
}

export default function ClusterPanelFeature({ deploymentId, profile: initial }: Props) {
  const regions = REGIONS.scaleway
  const offersQuery = useGetProviderOffers()
  const resize = useResizeCluster()
  const [profile, setProfile] = useState(initial)
  const [region, setRegion] = useState(regions[0])
  const [draft, setDraft] = useState<ProfileDraft>(() => draftFromProfile(initial))
  const [applied, setApplied] = useState<Schemas.ClusterProfile>()

  const offers = offersQuery.data

  if (!offers) return null

  const applicable = canApply(draft, profile, offers)

  const apply = () => {
    const request = toProfileRequest(draft)
    const next: Schemas.ClusterProfile = {
      control_plane:
        offers.control_planes.find((offer) => offer.id === request.control_plane_id) ??
        profile.control_plane,
      mode: request.mode,
      node_type: request.node_type,
      min_nodes: request.min_nodes,
      max_nodes: request.max_nodes,
      replication: request.replication,
    }
    resize.mutate({ deploymentId, profile: next })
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
      offers={offers}
      offersLoading={offersQuery.isLoading}
      draft={draft}
      onMode={(mode) => setDraft((current) => applyMode(current, mode, offers))}
      onControlPlane={(id) => setDraft((current) => ({ ...current, controlPlaneId: id }))}
      onMinNodes={(value) => setDraft((current) => setMinNodes(current, value))}
      onMaxNodes={(value) => setDraft((current) => setMaxNodes(current, value))}
      estimate={{
        loading: false,
        text: applicable ? describeEstimate(estimateOf(draft, offers)) : undefined,
      }}
      canApply={applicable}
      applying={resize.isPending}
      applied={applied}
      onApply={apply}
    />
  )
}
