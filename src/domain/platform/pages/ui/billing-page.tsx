import type { ReactNode } from 'react'

import { EmptyState, PageHeader } from '@/components/mockup'

export function BillingPage({ exits }: { exits: ReactNode }) {
  return (
    <>
      <PageHeader title='Billing' description='Revenue, sales and subscriptions.' />
      <EmptyState>Revenue figures are not available yet.</EmptyState>
      {exits}
    </>
  )
}
