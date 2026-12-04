import { useMemo } from 'react'

import { useDeployment, useUsageSeries } from '@/api/deployment.api'
import { useRealms } from '@/api/shared.api'
import { Box, PageHeader, SectionTitle } from '@/components/mockup'
import { toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { fD } from '@/lib/seeded'

import { dailySeries, minuteFloor } from '../../adapters/usage'
import { TOTAL_MAU } from '../../data/usage'
import { downloadText } from '../../logic/format'
import { omitDefault, USAGE_RANGES, type UsageSearch } from '../../search'
import { ErrorState, Loading } from './query-state'
import { ActiveUsersBox, RealmUsageTable, ResourcesBox } from '../ui/usage-parts'

type Props = {
  deploymentId: string
  search: UsageSearch
  onSearch: (patch: Partial<UsageSearch>) => void
}

export function UsageFeature({ deploymentId, search, onSearch }: Props) {
  const deployment = useDeployment(deploymentId)
  const allRealms = useRealms().data
  const realms = useMemo(
    () => (allRealms ?? []).filter((r) => r.deploymentId === deploymentId),
    [allRealms, deploymentId]
  )
  const range = USAGE_RANGES.find((r) => r === search.range) ?? '30d'
  const days = parseInt(range)
  const resRange = search.res ?? '1h'
  const total = realms.reduce((a, r) => a + r.mau, 0) || TOTAL_MAU
  const selected = realms.find((r) => r.id === search.realm) ?? null
  const share = selected ? selected.mau / total : 1

  const until = minuteFloor(Date.now())
  const series = useUsageSeries(deploymentId, 'active_users', until - days * 864e5, until)
  const points = useMemo(
    () =>
      dailySeries(series.data ?? [], days, until).map((p) => ({
        ...p,
        v: Math.round(p.v * share),
      })),
    [series.data, days, until, share]
  )
  const peak = points.reduce((a, p) => (p.v > a.v ? p : a), points[0]!)
  const average = Math.round(points.reduce((a, p) => a + p.v, 0) / points.length)
  const name = deployment?.name ?? ''

  const exportCsv = () => {
    const csv =
      'date,active_users\n' +
      points.map((p) => p.t.toISOString().slice(0, 10) + ',' + p.v).join('\n') +
      '\n'
    const file = `${name}-active-users-${range}.csv`
    downloadText(file, 'text/csv', csv)
    toast(`${file} saved`)
  }

  return (
    <>
      <PageHeader
        title='Usage'
        description={`How much of the plan ${name} uses.`}
        actions={<Button onClick={exportCsv}>Export CSV</Button>}
      />
      <div className='grid grid-cols-[minmax(0,1fr)_360px] gap-6 max-[1100px]:grid-cols-1'>
        {series.error ? (
          <ErrorState error={series.error} onRetry={() => void series.refetch()} />
        ) : series.isLoading ? (
          <Loading />
        ) : (
          <ActiveUsersBox
            points={points}
            average={average}
            peakLabel={fD(peak.t)}
            peakValue={peak.v}
            range={range}
            realm={selected?.name ?? null}
            onRange={(r) => onSearch({ range: omitDefault(r, '30d') })}
            onClearRealm={() => onSearch({ realm: undefined })}
          />
        )}
        <ResourcesBox range={resRange} onRange={(r) => onSearch({ res: omitDefault(r, '1h') })} />
      </div>
      <SectionTitle
        title='By realm'
        description='Click a realm to see only its users on the chart.'
      />
      <Box>
        <RealmUsageTable
          realms={realms.map((r) => ({ id: r.id, name: r.name, mau: r.mau }))}
          total={total}
          selected={selected?.id ?? null}
          onSelect={(id) => onSearch({ realm: search.realm === id ? undefined : id })}
        />
      </Box>
    </>
  )
}
