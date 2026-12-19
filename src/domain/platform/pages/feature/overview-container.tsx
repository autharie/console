import { useEffect, useMemo, useState } from 'react'

import {
  useFleetOverview,
  usePlatformDataPlanes,
  usePlatformTenants,
  useSignals,
  useStaffActions,
} from '@/api/platform.api'
import { go, platformPath } from '@/lib/nav'
import { useActivity } from '@/api/activity.api'
import { ACTIVITY_TABS, formatDuration, reservedShare } from '../../adapters/activity'
import { labelsOf, selectionOf, windowOf } from '../../range'
import { parseOverviewSearch } from '../../search'
import { short } from '@/lib/seeded'
import { OverviewPage } from '../ui/overview-page'
import { gate } from './gate'
import { RangeControl } from './range-control'
import { useSearchState } from './use-search-state'

const MINUTE = 6e4

const currentMinute = () => Math.floor(Date.now() / MINUTE) * MINUTE

function useMinuteClock(): number {
  const [now, setNow] = useState(currentMinute)
  useEffect(() => {
    const timer = setInterval(() => setNow(currentMinute()), MINUTE)
    return () => clearInterval(timer)
  }, [])
  return now
}

export function OverviewContainer() {
  const { search, update } = useSearchState(parseOverviewSearch)
  const now = useMinuteClock()
  const tenantsQuery = usePlatformTenants()
  const planesQuery = usePlatformDataPlanes()
  const fleet = useFleetOverview()
  const signals = useSignals()
  const staff = useStaffActions()
  const tenants = tenantsQuery.data ?? []
  const planes = planesQuery.data ?? []
  const w = useMemo(() => windowOf(selectionOf(search), now), [search, now])
  const activity = useActivity(w)
  const active =
    ACTIVITY_TABS.find((m) => m.key === (search.metric ?? 'sign_ins')) ?? ACTIVITY_TABS[0]
  const labels = labelsOf(w)

  const pilots = tenants.filter((t) => t.statusLabel === 'Pilot').length
  const degraded = planes.filter((d) => d.label === 'Degraded').length
  const counts = fleet.data?.counts
  const openSignals = signals.data ?? []

  const state = gate(tenantsQuery, planesQuery, fleet, signals, staff, activity)
  if (state) return state
  if (!activity.data) return null
  const view = activity.data
  const series = view.tabs.find((t) => t.key === active.key) ?? view.tabs[0]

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
      metricTabs={ACTIVITY_TABS.map((m, i) => {
        const delta = view.tabs[i].delta
        return {
          key: m.key,
          label: m.label,
          value: short(view.tabs[i].total),
          delta,
          good: delta === null || delta === 0 || delta > 0 === m.direction > 0,
        }
      })}
      metric={active.key}
      onMetric={(key) => update({ metric: key === 'sign_ins' ? undefined : key })}
      unit={active.unit}
      pts={series.pts}
      lab={labels.lab}
      full={labels.full}
      tiles={{
        actions: view.staff.pts,
        actionTotal: view.staff.total,
        cpuShare: reservedShare(planes),
        provisioningMedian: formatDuration(view.provisioning.median),
        provisioning: view.provisioning.pts,
      }}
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
