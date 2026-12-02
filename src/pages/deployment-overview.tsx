import { useMemo, useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { PageDeploymentOverview } from '@/domain/deployments/overview/page-deployment-overview'
import type { InstanceFacts } from '@/domain/deployments/overview/instance-summary'
import type { TrafficMetric, TrafficRange } from '@/domain/deployments/overview/traffic-panel'
import { describeDistribution } from '@/domain/cloud-providers/distribution'
import { OFFER_COPY } from '@/domain/deployments/offers'
import type { DeploymentStatus } from '@/domain/deployments/types/deployment'
import { formatCpu, formatMemory } from '@/domain/deployments/types/resources'
import {
  ACTIVITY,
  AVAILABILITY_DAYS,
  DEPLOYMENTS,
  FACTS,
  UPTIME,
  trafficFor,
} from '@/data/fixtures'
import { ClusterPanelPage } from './cluster-panel'

export function DeploymentOverviewPage() {
  const { deploymentId } = useParams({ strict: false }) as { deploymentId?: string }
  const deployment = DEPLOYMENTS.find((entry) => entry.id === deploymentId) ?? DEPLOYMENTS[0]

  const [metric, setMetric] = useState<TrafficMetric>('requests')
  const [range, setRange] = useState<TrafficRange>('7d')
  const [status, setStatus] = useState<DeploymentStatus>(deployment.status)
  const traffic = useMemo(() => trafficFor(range), [range])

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
      status={status}
      adminUrl={endpoint}
      facts={facts}
      traffic={traffic}
      trafficLoading={false}
      metric={metric}
      range={range}
      onMetricChange={setMetric}
      onRangeChange={setRange}
      availability={{
        days: AVAILABILITY_DAYS,
        uptime: UPTIME,
        probeIntervalSeconds: 60,
        isLoading: false,
      }}
      activity={ACTIVITY}
      activityLoading={false}
      power={{
        status,
        busy: false,
        onStop: () => setStatus('stopped'),
        onStart: () => setStatus('successful'),
      }}
      clusterPanel={
        typeof deployment.distribution === 'object' ? (
          <ClusterPanelPage
            key={deployment.id}
            profile={deployment.distribution.customer_cloud.profile}
          />
        ) : undefined
      }
    />
  )
}
