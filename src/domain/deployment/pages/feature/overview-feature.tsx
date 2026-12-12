import { useMemo } from 'react'

import {
  useActions,
  useActiveUsers,
  useActivity,
  useAvailability,
  useDeploymentDetail,
  useQuotas,
  useReleaseAvailability,
  useTrafficMetrics,
  useIssuer,
} from '@/api/deployment.api'
import { useMembers } from '@/api/shared.api'
import { Box, EmptyState } from '@/components/mockup'
import { toast } from '@/components/mockup/layer'
import { NavLink } from '@/components/shell/nav-link'
import { orgPath } from '@/lib/nav'
import { RANGE } from '@/lib/seeded'

import { actionRowOf } from '../../adapters/action'
import { offerLabel, offerSpec } from '../../adapters/offer'
import { egressIpOf } from '../../adapters/detail'
import { provisioningNotice } from '../../adapters/provisioning'
import { quotaItems } from '../../adapters/quotas'
import { summaryOf, toUptimeDays } from '../../adapters/availability'
import { nextRelease, nextWindowLabel } from '../../adapters/upgrade'
import {
  aggregationOf,
  deltaPercent,
  downsample,
  headline,
  RANGE_POINTS,
  RANGE_WINDOW_MINUTES,
} from '../../adapters/usage'
import { METRICS } from '../../data/metrics'
import { omitDefault, type OverviewSearch } from '../../search'
import type { Metric } from '../../types'
import { ActionsBox } from '../ui/actions-box'
import { AvailabilityPanel } from '../ui/availability-panel'
import { ActivityBox, InstanceBox, QuotasBox } from '../ui/overview-side'
import { OverviewView } from '../ui/overview-view'
import { TrafficPanel } from '../ui/traffic-panel'
import { AdminAccountFeature } from './admin-account-feature'
import { DeploymentHeaderFeature } from './deployment-header-feature'
import { firstProblem } from './first-problem'
import { ErrorState, Loading } from './query-state'
import { useSheetFromUrl } from './use-sheet-from-url'

type Props = {
  orgId: string
  deploymentId: string
  search: OverviewSearch
  onSearch: (patch: Partial<OverviewSearch>) => void
}

const linkClass = 'text-[13px] text-muted-foreground hover:text-brand'

function Pending({ title, query }: { title: string; query: Parameters<typeof firstProblem>[0] }) {
  return <Box title={title}>{firstProblem(query)}</Box>
}

export function OverviewFeature({ orgId, deploymentId, search, onSearch }: Props) {
  const range = search.range ?? '24h'
  const metricKey = search.metric ?? 'req'
  const detail = useDeploymentDetail(deploymentId)
  const releases = useReleaseAvailability(deploymentId)
  const traffic = useTrafficMetrics(deploymentId, range)
  const activeUsers = useActiveUsers(deploymentId, RANGE_WINDOW_MINUTES[range])
  const monthlyUsers = useActiveUsers(deploymentId, RANGE_WINDOW_MINUTES['30d'])
  const availability = useAvailability(deploymentId)
  const quotas = useQuotas(deploymentId)
  const members = useMembers().data
  const activity = useActivity(
    deploymentId,
    (userId) => members?.find((m) => m.userId === userId)?.name
  )
  const actions = useActions(deploymentId)
  const issuer = useIssuer(deploymentId)
  useSheetFromUrl(search.sheet)

  const [, , labelAxis, labelFull] = RANGE[range]
  const metrics: Metric[] = useMemo(
    () =>
      METRICS.map((m) => {
        const series = traffic.byMetric[m.key]
        const mode = aggregationOf(m.key)
        const value = series.current ? headline(series.current, mode) : 0
        const shown = m.key === 'mau' && activeUsers.data != null ? activeUsers.data : value
        const delta =
          series.current && series.previous
            ? deltaPercent(value, headline(series.previous, mode))
            : 0
        const entry = { value: shown, delta }
        return { ...m, byRange: { '24h': entry, '7d': entry, '30d': entry } }
      }),
    [traffic.byMetric, activeUsers.data]
  )
  const metric = metrics.find((m) => m.key === metricKey) ?? metrics[0]!
  const points = useMemo(
    () =>
      downsample(
        traffic.byMetric[metricKey].current ?? [],
        traffic.window,
        RANGE_POINTS[range],
        aggregationOf(metricKey)
      ),
    [traffic.byMetric, traffic.window, metricKey, range]
  )

  const view = detail.data?.view
  const next = view && releases.data ? nextRelease(releases.data, view.version) : null
  const days = useMemo(
    () => (availability.data ? toUptimeDays(availability.data, Date.now()) : []),
    [availability.data]
  )
  const actionRows = useMemo(() => {
    const now = Date.now()
    return actions.data?.pages.flatMap((page) => page.data.map((a) => actionRowOf(a, now))) ?? []
  }, [actions.data])
  const header = (
    <DeploymentHeaderFeature
      orgId={orgId}
      deploymentId={deploymentId}
      onUpgrade={() => onSearch({ sheet: 'upgrade' })}
    />
  )
  if (detail.error) {
    return (
      <>
        {header}
        <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />
      </>
    )
  }

  return (
    <OverviewView
      header={header}
      notice={provisioningNotice(detail.data?.provisioning)}
      nextVersion={next?.version ?? null}
      maintenance={nextWindowLabel(view?.maintenance_window, new Date())}
      onUpgrade={() => onSearch({ sheet: 'upgrade' })}
      traffic={
        traffic.error ? (
          <Box title='Traffic'>
            <ErrorState error={traffic.error} onRetry={traffic.refetch} />
          </Box>
        ) : traffic.isLoading && !traffic.byMetric.req.current ? (
          <Box title='Traffic'>
            <Loading />
          </Box>
        ) : (
          <TrafficPanel
            metrics={metrics}
            range={range}
            metric={metricKey}
            points={points}
            unit={metric.unit}
            labelAxis={labelAxis}
            labelFull={labelFull}
            onRange={(r) => onSearch({ range: omitDefault(r, '24h') })}
            onMetric={(m) => onSearch({ metric: omitDefault(m, 'req') })}
          />
        )
      }
      availability={
        availability.data ? (
          <AvailabilityPanel days={days} summary={summaryOf(availability.data)} />
        ) : (
          <Pending title='Availability' query={availability} />
        )
      }
      side={
        <>
          <AdminAccountFeature
            deploymentId={deploymentId}
            status={view?.status}
            host={view?.hostname ?? ''}
          />
          {view ? (
            <InstanceBox
              host={view.hostname ?? ''}
              issuer={issuer}
              egressIp={egressIpOf(detail.data?.egressAddress)}
              version={view.version}
              latest={next?.version ?? null}
              offer={offerLabel(view.offer)}
              offerSpec={offerSpec(view.resources)}
              runsOn={view.dataplane_id ? `Data plane ${view.dataplane_id.slice(0, 8)}` : '—'}
              created={new Date(view.created_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
              onCopied={() => toast('Copied')}
            />
          ) : (
            <Pending title='Instance' query={detail} />
          )}
          {quotas.data ? (
            <QuotasBox
              items={quotaItems(quotas.data, monthlyUsers.data ?? null)}
              link={
                <NavLink dest={orgPath(orgId, 'settings/billing')} className={linkClass}>
                  Change plan
                </NavLink>
              }
            />
          ) : (
            <Pending title='Quotas' query={quotas} />
          )}
          {activity.data ? (
            <ActivityBox
              items={activity.data}
              link={
                <NavLink dest={orgPath(orgId, 'audit')} className={linkClass}>
                  All
                </NavLink>
              }
            />
          ) : (
            <Pending title='Activity' query={activity} />
          )}
          <ActionsBox
            rows={actionRows}
            hasMore={actions.hasNextPage}
            loadingMore={actions.isFetchingNextPage}
            status={
              firstProblem(actions) ??
              (actionRows.length === 0 ? <EmptyState>No actions yet</EmptyState> : undefined)
            }
            onOpen={(row) => onSearch({ sheet: `action:${row.id}` })}
            onLoadMore={() => void actions.fetchNextPage()}
          />
        </>
      }
    />
  )
}
