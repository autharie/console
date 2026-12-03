import { useMemo } from 'react'

import {
  useFleetOverview,
  usePlatformDataPlanes,
  usePlatformTenants,
  useSignals,
  useStaffActions,
} from '@/api/platform.api'
import { go, platformPath } from '@/lib/nav'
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
import { gate } from './gate'
import { RangeControl } from './range-control'
import { useSearchState } from './use-search-state'

export function OverviewContainer() {
  const { search, update } = useSearchState(parseOverviewSearch)
  const tenantsQuery = usePlatformTenants()
  const planesQuery = usePlatformDataPlanes()
  const fleet = useFleetOverview()
  const signals = useSignals()
  const staff = useStaffActions()
  const tenants = tenantsQuery.data ?? []
  const planes = planesQuery.data ?? []
  const w = useMemo(() => windowOf(selectionOf(search)), [search])
  const active =
    ACTIVITY_METRICS.find((m) => m.key === (search.metric ?? 'sig')) ?? ACTIVITY_METRICS[0]
  const series = activitySeries(active, w)
  const labels = labelsOf(series.w)
  const tiles = overviewTiles(w)

  const pilots = tenants.filter((t) => t.statusLabel === 'Pilot').length
  const degraded = planes.filter((d) => d.label === 'Degraded').length
  const counts = fleet.data?.counts
  const openSignals = signals.data ?? []

  const state = gate(tenantsQuery, planesQuery, fleet, signals, staff)
  if (state) return state

  return (
    <OverviewPage
      range={<RangeControl search={search} update={(patch) => update(patch)} />}
      stats={[
        { label: 'organisations', value: tenants.length, sub: `${pilots} pilots` },
        {
          label: 'deployments',
          value: counts?.total ?? 0,
          sub: `${counts?.running ?? 0} running · ${counts?.upgrading ?? 0} upgrading · ${counts?.failed ?? 0} failed`,
        },
        { label: 'data planes', value: planes.length, sub: `${degraded} degraded`, tone: 'wa' },
        { label: 'open signals', value: openSignals.length, sub: 'need a look', tone: 'er' },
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
      signals={openSignals}
      onOpenDataPlane={(name) => {
        const plane = planes.find((d) => d.name === name)
        if (plane) go(platformPath(`dataplanes/${plane.id}`))
      }}
      versions={fleet.data?.versions ?? []}
      fleetTotal={counts?.total ?? 0}
      capacity={planes
        .filter((d) => d.cpu[1])
        .map((d) => ({
          label: d.name,
          value: d.cpu[0],
          max: d.cpu[1],
          text: `${d.cpu[0]} / ${d.cpu[1]} vCPU`,
        }))}
      staffActions={staff.data ?? []}
      onNavigate={(tail) => go(platformPath(tail))}
    />
  )
}
