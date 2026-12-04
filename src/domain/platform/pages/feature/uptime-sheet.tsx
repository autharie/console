import { useState } from 'react'

import { useDeploymentDowntime, useDeploymentUptime } from '@/api/platform.api'
import { Box, DataTable, RowList, SectionTitle, type Column } from '@/components/mockup'
import { SheetFrame, closeLayer } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Segmented } from '@/components/ui/segmented'
import { percentText, toDowntimeRows, type DowntimeRow } from '../../adapters/uptime'
import { EmptyRow } from '../ui/cells'
import { ErrorState, LoadingState } from './query-states'
import { SheetScope } from './sheet-scope'

const DAYS = ['7', '30', '90'] as const

const columns: Column<DowntimeRow>[] = [
  { key: 'start', header: 'Start', cell: (r) => r.start },
  { key: 'end', header: 'End', cell: (r) => r.end },
  { key: 'duration', header: 'Duration', align: 'right', cell: (r) => r.duration },
]

function Downtime({ deploymentId, days }: { deploymentId: string; days: number }) {
  const query = useDeploymentDowntime(deploymentId, days)
  if (query.error) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  if (!query.data) return <LoadingState />
  const rows = toDowntimeRows(query.data, new Date())
  if (!rows.length) return <EmptyRow>No downtime in the last {days} days.</EmptyRow>
  return (
    <Box>
      <DataTable columns={columns} rows={rows} rowKey={(r) => `${r.start}-${r.end}`} />
    </Box>
  )
}

export function UptimeSheet({ deploymentId }: { deploymentId: string }) {
  const [days, setDays] = useState<(typeof DAYS)[number]>('30')
  const uptime = useDeploymentUptime(deploymentId)
  return (
    <SheetScope>
      <SheetFrame title='Uptime' footer={<Button onClick={closeLayer}>Close</Button>}>
        {uptime.error ? (
          <ErrorState error={uptime.error} onRetry={() => void uptime.refetch()} />
        ) : uptime.data ? (
          <Box>
            <RowList
              rows={[
                { label: 'Last 24 hours', value: percentText(uptime.data.uptime_24h) },
                { label: 'Last 7 days', value: percentText(uptime.data.uptime_7d) },
                { label: 'Last 30 days', value: percentText(uptime.data.uptime_30d) },
              ]}
            />
          </Box>
        ) : (
          <LoadingState />
        )}
        <SectionTitle
          title='Downtime'
          actions={
            <Segmented
              value={days}
              onValueChange={setDays}
              options={DAYS.map((d) => ({ value: d, label: `${d} days` }))}
            />
          }
        />
        <Downtime deploymentId={deploymentId} days={Number(days)} />
      </SheetFrame>
    </SheetScope>
  )
}
