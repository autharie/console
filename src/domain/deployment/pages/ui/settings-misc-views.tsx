import type { ReactNode } from 'react'

import {
  Box,
  Callout,
  DataTable,
  Field,
  Meters,
  PageHeader,
  Pagination,
  SectionTitle,
  type Column,
  type MeterItem,
} from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'

import type { VersionHistoryEntry } from '../../types'
import { SettingRow } from './setting-row'

export function SettingsResourcesView({
  offer,
  meters,
  dataPlane,
  onChangeOffer,
}: {
  offer: string
  meters: MeterItem[]
  dataPlane: string
  onChangeOffer: () => void
}) {
  return (
    <>
      <PageHeader
        title='Resources'
        description='What this instance was given. Change the offer to get more.'
        actions={<Button onClick={onChangeOffer}>Change offer</Button>}
      />
      <Box title={`${offer} offer`}>
        <Meters items={meters} />
      </Box>
      <Callout tone='neutral' icon='info' className='mt-6'>
        Resources are reserved on <span className='font-mono'>{dataPlane}</span>. Changing offer
        restarts pods one at a time; sign-ins keep working.
      </Callout>
    </>
  )
}

type VersionProps = {
  current: string
  released: string | null
  nextVersion: string | null
  auto: boolean
  minor: boolean
  history: VersionHistoryEntry[]
  total: number
  page: number
  pageSize: number
  onUpgrade: () => void
  onAuto: (on: boolean) => void
  onMinor: (on: boolean) => void
  onPage: (page: number) => void
  onPageSize: (size: number) => void
}

export function SettingsVersionView(p: VersionProps) {
  const columns: Column<VersionHistoryEntry>[] = [
    { key: 'date', header: 'Date', cell: (h) => <span className='font-mono'>{h.date}</span> },
    { key: 'change', header: 'Change', cell: (h) => <span className='font-mono'>{h.change}</span> },
    { key: 'by', header: 'By', cell: (h) => <span className='text-muted-foreground'>{h.by}</span> },
  ]
  return (
    <>
      <PageHeader title='Version & upgrades' />
      <Box>
        <SettingRow
          title={<span className='font-medium'>Current version</span>}
          detail={`FerrisKey ${p.current}${p.released ? ` · released ${p.released}` : ''}`}
        >
          {p.nextVersion ? (
            <Button variant='pri' onClick={p.onUpgrade}>
              Upgrade to {p.nextVersion}…
            </Button>
          ) : null}
        </SettingRow>
        <SettingRow
          title={<span className='font-medium'>Automatic upgrades</span>}
          detail='Install new versions in the maintenance window.'
        >
          <Switch checked={p.auto} onCheckedChange={p.onAuto} aria-label='Automatic upgrades' />
        </SettingRow>
        <SettingRow
          title={<span className='font-medium'>Only non-breaking versions</span>}
          detail='Versions marked breaking wait for you.'
        >
          <Switch
            checked={p.minor}
            onCheckedChange={p.onMinor}
            disabled={!p.auto}
            aria-label='Only non-breaking versions'
          />
        </SettingRow>
      </Box>
      <SectionTitle title='History' />
      <Box>
        <DataTable
          columns={columns}
          rows={p.history}
          rowKey={(h) => h.id}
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
    </>
  )
}

type DangerProps = {
  name: string
  paused: boolean
  summary: ReactNode
  typed: string
  onTyped: (value: string) => void
  onPause: () => void
  onResume: () => void
  onDelete: () => void
}

export function SettingsDangerView(p: DangerProps) {
  return (
    <>
      <PageHeader title='Danger zone' description='These actions cannot be undone.' />
      <Box title={p.paused ? 'This deployment is paused' : 'Pause this deployment'}>
        <div className='p-4'>
          <p className='m-0 mb-3 text-muted-foreground'>
            {p.paused
              ? 'Pods are stopped. Users cannot sign in. Resume to start them again.'
              : 'Stops all pods. Users cannot sign in until you resume. Data is kept.'}
          </p>
          {p.paused ? (
            <Button variant='pri' onClick={p.onResume}>
              Resume
            </Button>
          ) : (
            <Button variant='outlineDanger' onClick={p.onPause}>
              Pause…
            </Button>
          )}
        </div>
      </Box>
      <div className='mt-6' />
      <Box title='Delete this deployment'>
        <div className='p-4'>
          <p className='m-0 mb-3 text-muted-foreground'>{p.summary}</p>
          <Field
            label={
              <>
                Type <span className='font-mono'>{p.name}</span> to confirm
              </>
            }
          >
            <Input
              value={p.typed}
              autoComplete='off'
              aria-label={`Type ${p.name} to confirm`}
              className='max-w-[320px]'
              onChange={(e) => p.onTyped(e.target.value)}
            />
          </Field>
          <Button variant='danger' disabled={p.typed !== p.name} onClick={p.onDelete}>
            Delete deployment…
          </Button>
        </div>
      </Box>
    </>
  )
}
