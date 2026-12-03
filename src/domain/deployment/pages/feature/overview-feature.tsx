import { useMemo } from 'react'

import { useDeployment } from '@/api/deployment.api'
import { useIssuer } from '@/api/shared.api'
import { toast } from '@/components/mockup/layer'
import { NavLink } from '@/components/shell/nav-link'
import { gen, RANGE } from '@/lib/seeded'
import { orgPath } from '@/lib/nav'

import { ACTIVITY, METRICS, QUOTAS, TRAFFIC_DIVISOR, UPTIME } from '../../data/metrics'
import { OFFER_SIZING } from '../../data/settings'
import { omitDefault, type OverviewSearch } from '../../search'
import { AvailabilityPanel } from '../ui/availability-panel'
import { ActivityBox, InstanceBox, QuotasBox } from '../ui/overview-side'
import { OverviewView } from '../ui/overview-view'
import { TrafficPanel } from '../ui/traffic-panel'
import { DeploymentHeaderFeature } from './deployment-header-feature'
import { useSheetFromUrl } from './use-sheet-from-url'

type Props = {
  orgId: string
  deploymentId: string
  search: OverviewSearch
  onSearch: (patch: Partial<OverviewSearch>) => void
}

const linkClass = 'text-[13px] text-muted-foreground hover:text-brand'

const offerSpec = (plan: string) => {
  const [cpu, memory, database] = OFFER_SIZING[plan] ?? OFFER_SIZING.Business ?? [2, 4, 20, 2]
  return `${cpu} vCPU · ${memory} GiB · ${database} GiB database`
}

export function OverviewFeature({ orgId, deploymentId, search, onSearch }: Props) {
  const range = search.range ?? '24h'
  const metricKey = search.metric ?? 'req'
  const deployment = useDeployment(deploymentId)
  const issuer = useIssuer().data ?? ''
  useSheetFromUrl(search.sheet)

  const metric = METRICS.find((m) => m.key === metricKey) ?? METRICS[0]!
  const [count, step, labelAxis, labelFull] = RANGE[range]
  const points = useMemo(() => {
    const base = metric.byRange[range].value
    const total = metric.key === 'mau' ? (base * count) / TRAFFIC_DIVISOR[range] : base
    const spike = metric.key === 'req' && range === '24h' ? 34 : -1
    return gen(count, step, total, metric.key.charCodeAt(0) + range.length, spike)
  }, [metric, range, count, step])

  return (
    <OverviewView
      header={
        <DeploymentHeaderFeature
          orgId={orgId}
          deploymentId={deploymentId}
          onUpgrade={() => onSearch({ sheet: 'upgrade' })}
        />
      }
      nextVersion='0.9.2'
      maintenance='Sun Dec 6 03:00'
      onUpgrade={() => onSearch({ sheet: 'upgrade' })}
      traffic={
        <TrafficPanel
          metrics={METRICS}
          range={range}
          metric={metricKey}
          points={points}
          unit={metric.unit}
          labelAxis={labelAxis}
          labelFull={labelFull}
          onRange={(r) => onSearch({ range: omitDefault(r, '24h') })}
          onMetric={(m) => onSearch({ metric: omitDefault(m, 'req') })}
        />
      }
      availability={<AvailabilityPanel days={UPTIME} />}
      side={
        <>
          <InstanceBox
            host={issuer ? new URL(issuer).host : ''}
            issuer={issuer}
            version={deployment?.version ?? ''}
            offer={deployment?.plan ?? ''}
            offerSpec={offerSpec(deployment?.plan ?? 'Business')}
            runsOn={deployment?.dataPlane ?? ''}
            created='Mar 4, 2026'
            onCopied={() => toast('Copied')}
          />
          <QuotasBox
            items={QUOTAS}
            link={
              <NavLink dest={orgPath(orgId, 'settings/billing')} className={linkClass}>
                Change plan
              </NavLink>
            }
          />
          <ActivityBox
            items={ACTIVITY.map((a) => ({ icon: a.icon, name: a.name, sub: a.sub, time: a.time }))}
            link={
              <NavLink dest={orgPath(orgId, 'audit')} className={linkClass}>
                All
              </NavLink>
            }
          />
        </>
      }
    />
  )
}
