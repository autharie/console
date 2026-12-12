import type { Schemas } from '@/api/api.client'

import { provisioningNotice } from './provisioning'
import { detailPollMs } from './status'

export type DeploymentDetail = {
  view: Schemas.DeploymentView
  provisioning: Schemas.Provisioning | null
  egressAddress: string | null
}

export const PROVISIONING_POLL_MS = 5000

export const detailOf = (response: Schemas.GetDeploymentResponse): DeploymentDetail => ({
  view: response.data,
  provisioning: response.provisioning ?? null,
  egressAddress: response.egress_address ?? null,
})

export const egressIpOf = (egressAddress: string | null | undefined): string | null =>
  egressAddress && egressAddress.trim() !== '' ? egressAddress : null

export function refetchMs(detail: DeploymentDetail | undefined): number | false {
  if (provisioningNotice(detail?.provisioning)?.tone === 'progress') return PROVISIONING_POLL_MS
  return detailPollMs(detail?.view.status)
}
