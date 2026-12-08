import type { ReactNode } from 'react'

import {
  Box,
  Pad,
  DataTable,
  Pagination,
  RowList,
  SectionTitle,
  StatusDot,
  type Column,
} from '@/components/mockup'
import { Button } from '@/components/ui/button'

import type { BackupSchedule, Snapshot } from '../../types'
import { dayName } from '../../adapters/upgrade'
import { SimpleSelect } from './simple-select'

type BackupsViewProps = {
  header: ReactNode
  deploymentName: string
  schedule: BackupSchedule
  snapshots: Snapshot[]
  total: number
  page: number
  pageSize: number
  lastSnapshot: string
  lastRestoreTest: string
  recoveries: Array<{ id: string; name: string }>
  recovery: string | null
  restored?: string | null
  onRecovery: (id: string) => void
  onEditSchedule: () => void
  onSnapshot: () => void
  onRestore: (snapshot: Snapshot) => void
  onCutover: () => void
  onPage: (page: number) => void
  onPageSize: (size: number) => void
}

export function BackupsView(p: BackupsViewProps) {
  const columns: Column<Snapshot>[] = [
    { key: 'name', header: 'Snapshot', cell: (s) => <span className='font-medium'>{s.name}</span> },
    {
      key: 'size',
      header: 'Size',
      hideOnMobile: true,
      cell: (s) => <span className='text-muted-foreground'>{s.size}</span>,
    },
    { key: 'kind', header: 'Type', cell: (s) => s.kind },
    {
      key: 'status',
      header: 'Status',
      cell: (s) => <StatusDot tone={s.status}>{s.statusLabel}</StatusDot>,
    },
    {
      key: 'action',
      header: '',
      shrink: true,
      cell: (s) =>
        s.status === 'ok' ? (
          <Button size='sm' onClick={() => p.onRestore(s)}>
            Restore…
          </Button>
        ) : null,
    },
  ]
  const frequency =
    p.schedule.frequency === 'Every day'
      ? `Every day at ${p.schedule.at} (Paris)`
      : p.schedule.day
        ? `Every week on ${dayName(p.schedule.day)} at ${p.schedule.at} (Paris)`
        : p.schedule.frequency
  const named = p.restored ? { id: p.restored, name: p.restored } : null
  const options = p.recoveries.length > 0 ? p.recoveries : named ? [named] : []
  const restored = options.find((r) => r.id === p.recovery) ?? options[0] ?? null
  return (
    <>
      {p.header}
      <Box title='Schedule'>
        <RowList
          rows={[
            { label: 'Frequency', value: frequency },
            { label: 'Retention', value: p.schedule.retention },
            { label: 'Last snapshot', value: p.lastSnapshot },
            { label: 'Last restore test', value: p.lastRestoreTest },
          ]}
        />
        <Pad className='flex flex-wrap gap-2 pt-0'>
          <Button onClick={p.onEditSchedule}>Edit schedule</Button>
          <Button variant='ghost' onClick={p.onSnapshot}>
            Take snapshot now
          </Button>
        </Pad>
      </Box>
      <SectionTitle
        title='Archives'
        description={`Restoring creates a new deployment from a snapshot. ${p.deploymentName} keeps running until you cut over.`}
      />
      <Box>
        <DataTable
          columns={columns}
          rows={p.snapshots}
          rowKey={(s) => s.id}
          footer={
            <Pagination
              page={p.page}
              pageSize={p.pageSize}
              total={p.total}
              onPageChange={p.onPage}
              onPageSizeChange={p.total > 10 ? p.onPageSize : undefined}
            />
          }
        />
      </Box>
      <SectionTitle
        title='Cutover'
        description={`After a restore, move traffic from ${p.deploymentName} to the restored deployment.`}
      />
      <Box>
        <div className='flex flex-wrap items-center gap-2 p-4'>
          <div className='w-[260px]'>
            <SimpleSelect
              label='Restored deployment'
              value={restored?.id ?? ''}
              onChange={p.onRecovery}
              options={options.map((r) => ({ value: r.id, label: r.name }))}
              placeholder='Choose a restored deployment'
              disabled={!restored}
              className='data-[placeholder]:text-foreground'
            />
          </div>
          {restored ? (
            <>
              <Button variant='pri' onClick={p.onCutover}>
                Start cutover…
              </Button>
              <span className='text-[13px] text-subtle'>
                Test {restored.name} before moving traffic.
              </span>
            </>
          ) : (
            <>
              <Button disabled>Start cutover</Button>
              <span className='text-[13px] text-subtle'>No restored deployment yet.</span>
            </>
          )}
        </div>
      </Box>
    </>
  )
}
