import { useMemo, useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { deploymentFor } from '@/data/observability/deployment'
import { ACTIVE_USERS, usageSeries } from '@/data/observability/usage'
import { PageUsage } from '@/domain/usage/pages/ui/page-usage'
import { periodFor, type PeriodKey } from '@/domain/usage/periods'

export function UsagePage() {
  const { deploymentId } = useParams({ strict: false }) as { deploymentId?: string }
  const deployment = deploymentFor(deploymentId)

  const [periodKey, setPeriodKey] = useState<PeriodKey>('24h')
  // Pinned when the period is chosen, so the chart does not shift under the reader.
  const [until, setUntil] = useState(() => Date.now())

  const period = periodFor(periodKey)
  const series = useMemo(() => usageSeries(period, until), [period, until])

  return (
    <PageUsage
      deployment={deployment}
      period={period}
      onPeriodChange={(key) => {
        setPeriodKey(key)
        setUntil(Date.now())
      }}
      series={series}
      activeUsers={ACTIVE_USERS[periodKey]}
      isLoading={false}
    />
  )
}
