import type { Schemas } from '@/api/api.client'
import type { ProfileDraft } from '@/domain/cloud-providers/profile'

export const CLUSTER_PROFILE: Schemas.ClusterProfile = {
  control_plane: { id: 'kapsule-dedicated', kind: 'dedicated', monthly_price: 6500 },
  mode: 'standard',
  node_type: 'PRO2-S',
  min_nodes: 2,
  max_nodes: 4,
  replication: 2,
}

export const PROVIDER_OFFERS: Schemas.ProviderOffers = {
  control_planes: [
    { id: 'kapsule-mutualized', kind: 'mutualized', monthly_price: 0 },
    { id: 'kapsule-dedicated', kind: 'dedicated', monthly_price: 6500 },
  ],
  node_types: [
    { node_type: 'DEV1-M', monthly_price: 1400 },
    { node_type: 'PRO2-XXS', monthly_price: 3800 },
    { node_type: 'PRO2-S', monthly_price: 7600 },
  ],
}

/** What the platform would answer for a draft: the control plane plus the nodes. */
export function estimateOf(
  draft: ProfileDraft,
  offers: Schemas.ProviderOffers
): Schemas.CostEstimate {
  const controlPlane =
    offers.control_planes.find((offer) => offer.id === draft.controlPlaneId)?.monthly_price ?? 0
  const node =
    offers.node_types.find((offer) => offer.node_type === draft.nodeType)?.monthly_price ?? 0

  return {
    min: controlPlane + node * draft.minNodes,
    max: controlPlane + node * draft.maxNodes,
  }
}
