import { useState } from 'react'
import { useParams } from '@tanstack/react-router'
import {
  useGetActivity,
  useGetAvailability,
  useGetDeployments,
  useGetTraffic,
  useSetDeploymentStatus,
} from '@/api/deployment.api'
import { FACTS } from '@/data/fixtures'
import { describeDistribution } from '@/domain/cloud-providers/distribution'
import ClusterPanelFeature from '@/domain/cloud-providers/pages/feature/cluster-panel-feature'
import { PageDeploymentOverview } from '../../overview/page-deployment-overview'
import type { InstanceFacts } from '../../overview/instance-summary'
import type { TrafficMetric, TrafficRange } from '../../overview/traffic-panel'
import { OFFER_COPY } from '../../offers'
import { formatCpu, formatMemory } from '../../types/resources'

export default function PageDeploymentOverviewFeature() {
  const { deploymentId } = useParams({ strict: false }) as { deploymentId?: string }
  const [metric, setMetric] = useState<TrafficMetric>('requests')
  const [range, setRange] = useState<TrafficRange>('7d')

  const deployments = useGetDeployments()
  const traffic = useGetTraffic(range)
  const activity = useGetActivity()
  const availability = useGetAvailability()
  const setStatus = useSetDeploymentStatus()

  const all = deployments.data
  const deployment = all ? (all.find((entry) => entry.id === deploymentId) ?? all[0]) : undefined

  if (!deployment) return null

  const endpoint = `https://${deployment.name}.autharie.dev`
  const facts: InstanceFacts = {
    ...FACTS,
    kind: deployment.kind,
    endpoint,
    issuer: `${endpoint}/realms/master`,
    offer: deployment.offer ? OFFER_COPY[deployment.offer].label : FACTS.offer,
    resources: `${formatCpu(deployment.resources.cpu_millis)} · ${formatMemory(deployment.resources.memory_mib)}`,
    runsOn: describeDistribution(deployment.distribution),
    createdAt: Date.parse(deployment.created_at),
  }

  return (
    <PageDeploymentOverview
      name={deployment.name}
      engine={deployment.kind === 'ferriskey' ? 'FerrisKey' : 'Keycloak'}
      status={deployment.status}
      adminUrl={endpoint}
      facts={facts}
      traffic={traffic.data ?? []}
      trafficLoading={traffic.isLoading}
      metric={metric}
      range={range}
      onMetricChange={setMetric}
      onRangeChange={setRange}
      availability={{
        days: availability.data?.days ?? [],
        uptime: availability.data?.uptime ?? 0,
        probeIntervalSeconds: 60,
        isLoading: availability.isLoading,
      }}
      activity={activity.data ?? []}
      activityLoading={activity.isLoading}
      power={{
        status: deployment.status,
        busy: setStatus.isPending,
        onStop: () => setStatus.mutate({ deploymentId: deployment.id, status: 'stopped' }),
        onStart: () => setStatus.mutate({ deploymentId: deployment.id, status: 'successful' }),
      }}
      clusterPanel={
        typeof deployment.distribution === 'object' ? (
          <ClusterPanelFeature
            key={deployment.id}
            deploymentId={deployment.id}
            profile={deployment.distribution.customer_cloud.profile}
          />
        ) : undefined
      }
    />
  )
}
