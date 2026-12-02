import {
  useGetBillingAccount,
  useGetEstimate,
  useGetStatements,
  usePutBillingAccount,
} from '@/api/billing.api'
import { useGetDeployments } from '@/api/deployment.api'
import { PageBilling } from '../ui/page-billing'

export default function PageBillingFeature() {
  const account = useGetBillingAccount()
  const statements = useGetStatements()
  const estimate = useGetEstimate()
  const deployments = useGetDeployments()
  const save = usePutBillingAccount()

  const names = new Map((deployments.data ?? []).map((entry) => [entry.id, entry.name] as const))

  return (
    <PageBilling
      account={account.data ?? null}
      statements={statements.data ?? []}
      estimate={estimate.data}
      names={names}
      canManage
      isLoading={account.isLoading || statements.isLoading || deployments.isLoading}
      estimateLoading={estimate.isLoading}
      isSaving={save.isPending}
      isOpening={false}
      onSave={(request) => save.mutate(request)}
      onAddPaymentMethod={() => undefined}
    />
  )
}
