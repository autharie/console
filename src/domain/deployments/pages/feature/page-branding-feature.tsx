import type { Schemas } from '@/api/api.client'
import { useGetBranding, useSendBranding } from '@/api/branding.api'
import { toBranding, type BrandingForm } from '../../branding'
import { useDeploymentId } from '../../hooks/use-deployment-id'
import { PageBranding } from '../ui/page-branding'

export default function PageBrandingFeature() {
  const deploymentId = useDeploymentId()
  const branding = useGetBranding(deploymentId)
  const send = useSendBranding(deploymentId)

  const submit = (value: Schemas.Branding | null) => {
    if (!send.isPending) send.mutate(value)
  }

  return (
    <PageBranding
      isLoading={branding.isLoading}
      feature={branding.data && { feature: 'branding', open: branding.data.open }}
      tier={branding.data?.tier}
      state={branding.data?.state}
      isSaving={send.isPending}
      onApply={(form: BrandingForm) => submit(toBranding(form))}
      onReset={() => submit(null)}
    />
  )
}
