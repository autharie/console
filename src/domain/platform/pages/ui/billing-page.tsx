import { EmptyState, PageHeader } from '@/components/mockup'

export function BillingPage() {
  return (
    <>
      <PageHeader title='Billing' description='Revenue, sales and subscriptions.' />
      <EmptyState>Revenue figures are not available yet.</EmptyState>
    </>
  )
}
