import type { Schemas } from '@/api/api.client'
import { BILLING_ACCOUNT, ESTIMATE, STATEMENTS } from '@/data/fixtures'

interface BillingDb {
  account: Schemas.BillingAccountResponse
  statements: Schemas.StatementSummary[]
  estimate: Schemas.StatementResponse
}

export const billingDb: BillingDb = {
  account: structuredClone(BILLING_ACCOUNT),
  statements: structuredClone(STATEMENTS),
  estimate: structuredClone(ESTIMATE),
}
