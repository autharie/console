import { useMemo } from 'react'

import { usePlatformDataPlanes, usePlatformTenants } from '@/api/platform.api'
import { go, platformPath } from '@/lib/nav'
import { FLEET_TOTAL, FLEET_VERSIONS, SIGNALS, STAFF_ACTIONS } from '../../data/overview'
import {
  ACTIVITY_METRICS,
  activityDelta,
  activitySeries,
  activityValue,
  overviewTiles,
} from '../../metrics'
import { labelsOf, selectionOf, windowOf } from '../../range'
import { parseOverviewSearch } from '../../search'
import { short } from '@/lib/seeded'
import { OverviewPage } from '../ui/overview-page'
import { RangeControl } from './range-control'
import { useSearchState } from './use-search-state'

export function OverviewContainer() {
  const { search, update } = useSearchState(parseOverviewSearch)
  const tenants = usePlatformTenants().data ?? []
  const planes = usePlatformDataPlanes().data ?? []
  const w = useMemo(() => windowOf(selectionOf(search)), [search])
  const active =
    ACTIVITY_METRICS.find((m) => m.key === (search.metric ?? 'sig')) ?? ACTIVITY_METRICS[0]
  const series = activitySeries(active, w)
  const labels = labelsOf(series.w)
  const tiles = overviewTiles(w)

  const pilots = tenants.filter((t) => t.statusLabel === 'Pilot').length
  const degraded = planes.filter((d) => d.label === 'Degraded').length

  return (
    <OverviewPage
      range={<RangeControl search={search} update={(patch) => update(patch)} />}
      stats={[
        { label: 'organisations', value: tenants.length, sub: `${pilots} pilots` },
        { label: 'deployments', value: '38', sub: '35 running · 2 upgrading · 1 failed' },
        { label: 'data planes', value: planes.length, sub: `${degraded} degraded`, tone: 'wa' },
        { label: 'open signals', value: '2', sub: 'need a look', tone: 'er' },
      ]}
      metricTabs={ACTIVITY_METRICS.map((m) => {
        const delta = activityDelta(m, w.days)
        return {
          key: m.key,
          label: m.label,
          value: short(activityValue(m, w.days)),
          delta,
          good: delta >= 0 === m.direction > 0,
        }
      })}
      metric={active.key}
      onMetric={(key) => update({ metric: key === 'sig' ? undefined : key })}
      unit={active.unit}
      pts={series.pts}
      lab={labels.lab}
      full={labels.full}
      tiles={tiles}
      signals={SIGNALS}
      onOpenDataPlane={(name) => {
        const plane = planes.find((d) => d.name === name)
        if (plane) go(platformPath(`dataplanes/${plane.id}`))
      }}
      versions={FLEET_VERSIONS}
      fleetTotal={FLEET_TOTAL}
      capacity={planes
        .filter((d) => d.cpu[1])
        .map((d) => ({
          label: d.name,
          value: d.cpu[0],
          max: d.cpu[1],
          text: `${d.cpu[0]} / ${d.cpu[1]} vCPU`,
        }))}
      staffActions={STAFF_ACTIONS}
      onNavigate={(tail) => go(platformPath(tail))}
    />
  )
}
