import { useMemo } from 'react'

import { useActiveUsers, useRealm } from '@/api/identity.api'
import { useIssuer } from '@/api/deployment.api'
import { EmptyState } from '@/components/mockup'
import { openSheetByKey, toast } from '@/components/mockup/layer'
import { applicationNewPath, deploymentPath, go, realmPath } from '@/lib/nav'
import { NOW } from '@/lib/seeded'

import { LOCKED_SERIES, METRICS } from '../../data/constants'
import {
  activitySeries,
  chartLabels,
  metricDelta,
  metricOf,
  metricValue,
  overviewWindow,
  rangeLabel,
  tileSeries,
} from '../../lib/series'
import type { MetricKey, OverviewRange } from '../../types'
import { OverviewPage } from '../ui/overview-page'
import { useRealmIds } from './hooks'
import { parseOverview } from './search'
import { useSearchState, useSheetFromUrl } from './url'

export function OverviewFeature() {
  const { orgId, deploymentId, realmId } = useRealmIds()
  const [search, update] = useSearchState(parseOverview)
  useSheetFromUrl(search.sheet)
  const realm = useRealm(realmId)
  const activeUsers = useActiveUsers()
  const issuer = useIssuer(deploymentId, realmId)
  const range: OverviewRange = search.range ?? '30d'
  const metric = metricOf(search.metric)
  const win = useMemo(
    () => overviewWindow(range, search.from, search.to),
    [range, search.from, search.to]
  )
  const points = useMemo(() => activitySeries(metric, win), [metric, win])
  const tiles = useMemo(() => tileSeries(), [])
  const labels = useMemo(() => chartLabels(win), [win])

  if (!realm) return <EmptyState>Loading realm…</EmptyState>

  const setMetric = (key: MetricKey) => update({ metric: key === 'sig' ? undefined : key })
  const setRange = (next: OverviewRange) =>
    update({
      range: next === '30d' ? undefined : next,
      from: undefined,
      to: undefined,
    })

  return (
    <OverviewPage
      realmName={realm.name}
      mau={realm.mau || activeUsers.data || 0}
      issuer={issuer}
      tiles={{
        mauSeries: tiles.mau,
        hourly: tiles.hourly,
        peak: tiles.peak,
        peakIndex: tiles.peakIndex,
        locked: LOCKED_SERIES,
        lockedDay: (i) => new Date(NOW.getTime() - (LOCKED_SERIES.length - 1 - i) * 864e5),
      }}
      activity={{
        metric: metric.key,
        range,
        from: search.from,
        to: search.to,
        rangeLabel: rangeLabel(range, search.from, search.to),
        points,
        unit: metric.unit,
        lab: labels.lab,
        full: labels.full,
        days: win.days,
        values: METRICS.map((def) => ({
          def,
          value: metricValue(def, win.days),
          delta: metricDelta(def, win.days),
        })),
        onMetric: setMetric,
        onRange: setRange,
        onCustomRange: (from, to) => update({ range: 'custom', from, to }),
      }}
      loginTarget={realmPath(orgId, deploymentId, realmId, 'branding/themes')}
      brandingTarget={realmPath(orgId, deploymentId, realmId, 'branding/themes')}
      logsTarget={deploymentPath(orgId, deploymentId, 'observability/logs')}
      onNewRealm={() => openSheetByKey('newrealm')}
      onNewApplication={() => go(applicationNewPath(orgId, deploymentId, realmId))}
      onNewUser={() => openSheetByKey('newuser')}
      onCopied={() => toast('Copied')}
    />
  )
}
