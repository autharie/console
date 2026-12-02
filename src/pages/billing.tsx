import { useState } from 'react'
import { PageBilling } from '@/domain/billing/pages/ui/page-billing'
import { BILLING_ACCOUNT, DEPLOYMENT_NAMES, ESTIMATE, STATEMENTS } from '@/data/fixtures'

export function BillingPage() {
  const [account, setAccount] = useState(BILLING_ACCOUNT)

  return (
    <PageBilling
      account={account}
      statements={STATEMENTS}
      estimate={ESTIMATE}
      names={DEPLOYMENT_NAMES}
      canManage
      isLoading={false}
      estimateLoading={false}
      isSaving={false}
      isOpening={false}
      onSave={(request) => setAccount((current) => ({ ...current, ...request }))}
      onAddPaymentMethod={() => undefined}
    />
  )
}
