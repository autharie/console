import type { Schemas } from '@/api/api.client'

export type ProvisioningNotice = {
  tone: 'progress' | 'failed'
  title: string
  detail: string | null
}

const WAIT = 'This takes several minutes. The page refreshes by itself.'

const STEP_TITLES: Record<Schemas.ProvisioningStep, string> = {
  creating_infrastructure: 'Creating the cluster',
  installing_data_plane: 'Installing the data plane',
  setting_up_iam: 'Starting the identity service',
}

export function provisioningNotice(
  provisioning: Schemas.Provisioning | null | undefined
): ProvisioningNotice | null {
  if (!provisioning || provisioning.status === 'ready') return null
  if (provisioning.status === 'failed') {
    return {
      tone: 'failed',
      title: 'The cluster could not be built',
      detail: provisioning.failure_reason ?? null,
    }
  }
  return {
    tone: 'progress',
    title: provisioning.step ? STEP_TITLES[provisioning.step] : 'Preparing the cluster',
    detail: WAIT,
  }
}
