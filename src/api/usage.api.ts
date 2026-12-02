import { useQuery } from '@tanstack/react-query'
import { usageSeries } from '@/data/observability/usage'
import { periodFor, type PeriodKey } from '@/domain/usage/periods'
import { respond } from './mock/respond'
import { usageDb } from './mock/usage.db'

export const usageKeys = {
  series: (deploymentId: string, periodKey: PeriodKey, until: number) =>
    ['usage', deploymentId, periodKey, until] as const,
}

export const useGetUsage = (deploymentId: string, periodKey: PeriodKey, until: number) =>
  useQuery({
    queryKey: usageKeys.series(deploymentId, periodKey, until),
    queryFn: () =>
      respond({
        series: usageSeries(periodFor(periodKey), until),
        activeUsers: usageDb.activeUsers[periodKey],
      }),
  })
