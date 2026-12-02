import { ACTIVE_USERS } from '@/data/observability/usage'
import type { PeriodKey } from '@/domain/usage/periods'

interface UsageDb {
  activeUsers: Record<PeriodKey, number>
}

export const usageDb: UsageDb = {
  activeUsers: structuredClone(ACTIVE_USERS),
}
