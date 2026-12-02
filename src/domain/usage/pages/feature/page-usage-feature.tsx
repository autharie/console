import { useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { useGetDeployments } from '@/api/deployment.api'
import { useGetUsage } from '@/api/usage.api'
import { PageUsage } from '../ui/page-usage'
import { periodFor, type PeriodKey } from '../../periods'

export default function PageUsageFeature() {
  const { deploymentId } = useParams({ strict: false }) as { deploymentId?: string }
  const deployments = useGetDeployments()
  const deployment =
    deployments.data?.find((entry) => entry.id === deploymentId) ?? deployments.data?.[0]

  const [periodKey, setPeriodKey] = useState<PeriodKey>('24h')
  const [until, setUntil] = useState(() => Date.now())

  const usage = useGetUsage(deployment?.id ?? '', periodKey, until)

  return (
    <PageUsage
      deployment={deployment}
      period={periodFor(periodKey)}
      onPeriodChange={(key) => {
        setPeriodKey(key)
        setUntil(Date.now())
      }}
      series={usage.data?.series ?? []}
      activeUsers={usage.data?.activeUsers}
      isLoading={deployments.isLoading || usage.isLoading}
    />
  )
}
