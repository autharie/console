import type { ReactNode } from 'react'

import {
  Box,
  Pad,
  DataTable,
  Field,
  Pagination,
  RowList,
  SectionTitle,
  StatusDot,
  type Column,
} from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'

import type { BackupSchedule, Snapshot } from '../../types'
import { dayName } from '../../adapters/upgrade'
import { SettingRow } from './setting-row'
import { SimpleSelect } from './simple-select'

type BackupsViewProps = {
  header: ReactNode
  deploymentName: string
  schedule: BackupSchedule
  extcopy: boolean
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
  onToggleCopy: (on: boolean) => void
  onTestCopy: () => void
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
      <div className='grid grid-cols-2 gap-6 max-[860px]:grid-cols-1'>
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
        <Box title='Copy to your own bucket'>
          <SettingRow
            title='Send a copy of every snapshot to an S3-compatible bucket you own.'
            detail='Keeps a backup outside Autharie.'
          >
            <Switch
              checked={p.extcopy}
              onCheckedChange={p.onToggleCopy}
              aria-label='Copy to your own bucket'
            />
          </SettingRow>
          {p.extcopy ? (
            <div className='p-4'>
              <Field label='Bucket URL'>
                <Input defaultValue='s3://acme-backups/autharie' aria-label='Bucket URL' />
              </Field>
              <div className='grid grid-cols-2 gap-3 max-sm:grid-cols-1'>
                <Field label='Access key'>
                  <Input defaultValue='SCW8Q2…' aria-label='Access key' />
                </Field>
                <Field label='Region'>
                  <Input defaultValue='fr-par' aria-label='Region' />
                </Field>
              </div>
              <Button variant='pri' onClick={p.onTestCopy}>
                Test and save
              </Button>
            </div>
          ) : null}
        </Box>
      </div>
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
