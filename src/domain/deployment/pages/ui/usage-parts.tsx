import { Box, Chart, Tag } from '@/components/mockup'
import { Segmented } from '@/components/ui/segmented'
import { fD, fmt, type Pt } from '@/lib/seeded'
import { cn } from '@/lib/utils'

import type { ResourceRange, UsageRange } from '../../types'
import { RESOURCE_LIMITS, RESOURCE_SAMPLES } from '../../data/usage'
import { RowsTable, type RowsColumn } from './rows-table'

export type RealmUsage = { id: string; name: string; mau: number }

export function ActiveUsersBox({
  points,
  average,
  peakLabel,
  peakValue,
  range,
  realm,
  onRange,
  onClearRealm,
}: {
  points: Pt[]
  average: number
  peakLabel: string
  peakValue: number
  range: UsageRange
  realm: string | null
  onRange: (range: UsageRange) => void
  onClearRealm: () => void
}) {
  return (
    <Box
      title={
        <>
          Active users per day
          {realm ? (
            <span className='ml-1.5'>
              <Tag tone='br' onRemove={onClearRealm} removeLabel='Show all realms'>
                {realm}
              </Tag>
            </span>
          ) : null}
        </>
      }
      actions={
        <Segmented
          value={range}
          onValueChange={onRange}
          options={(['7d', '30d', '90d'] as const).map((x) => ({
            value: x,
            label: `${parseInt(x)} d`,
          }))}
        />
      }
    >
      <div className='grid grid-cols-2 gap-4 px-4 pt-4'>
        <div>
          <small className='text-[13px] text-muted-foreground'>Average per day</small>
          <b className='block text-[22px]/[30px] font-medium tabular-nums'>{fmt(average)}</b>
        </div>
        <div>
          <small className='text-[13px] text-muted-foreground'>Peak · {peakLabel}</small>
          <b className='block text-[22px]/[30px] font-medium tabular-nums'>{fmt(peakValue)}</b>
        </div>
      </div>
      <Chart
        pts={points}
        unit='active users'
        lab={fD}
        full={(t) =>
          t.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
        }
        className='mx-2 mt-3 mb-2'
      />
    </Box>
  )
}

export function ResourcesBox({
  range,
  onRange,
}: {
  range: ResourceRange
  onRange: (range: ResourceRange) => void
}) {
  const samples = RESOURCE_SAMPLES[range]
  return (
    <Box
      title='Resources'
      actions={
        <Segmented
          value={range}
          onValueChange={onRange}
          options={[
            { value: '1h', label: '1 h' },
            { value: '24h', label: '24 h' },
            { value: '7d', label: '7 d' },
          ]}
        />
      }
    >
      <div className='grid gap-4 p-4'>
        {samples.map(([avg, peak], i) => {
          const res = RESOURCE_LIMITS[i]
          if (!res) return null
          const p = avg / res.limit
          const pp = peak / res.limit
          return (
            <div key={res.name}>
              <div className='mb-1.5 flex justify-between gap-3 text-[13.5px]'>
                <span>{res.name}</span>
                <span className='text-muted-foreground tabular-nums'>
                  {avg} <span className='text-subtle'>avg ·</span> {peak}{' '}
                  <span className='text-subtle'>
                    peak / {res.limit} {res.unit}
                  </span>
                </span>
              </div>
              <div className='relative h-1 rounded-xs bg-secondary'>
                <i
                  className={cn(
                    'block h-full rounded-xs bg-brand',
                    pp > 0.85 ? 'bg-er' : pp > 0.6 && 'bg-wa'
                  )}
                  style={{ width: `${Math.min(100, p * 100).toFixed(1)}%` }}
                />
                <u
                  title={`Peak ${peak} ${res.unit}`}
                  className='absolute -top-[3px] -bottom-[3px] -ml-px w-0.5 rounded-[1px] bg-foreground'
                  style={{ left: `${Math.min(99.5, pp * 100).toFixed(1)}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
      <div className='flex flex-wrap gap-x-[18px] gap-y-2 px-4 pb-4 text-[13px] text-muted-foreground'>
        <span className='inline-flex items-center gap-1.5'>
          <i className='inline-block size-2 rounded-xs bg-brand' />
          average
        </span>
        <span className='inline-flex items-center gap-1.5'>
          <i className='inline-block h-2 w-0.5 rounded-xs bg-foreground' />
          peak
        </span>
      </div>
    </Box>
  )
}

export function RealmUsageTable({
  realms,
  total,
  selected,
  onSelect,
}: {
  realms: RealmUsage[]
  total: number
  selected: string | null
  onSelect: (id: string) => void
}) {
  const columns: RowsColumn<RealmUsage>[] = [
    { key: 'realm', header: 'Realm', cell: (r) => <span className='font-medium'>{r.name}</span> },
    { key: 'mau', header: 'MAU', align: 'right', cell: (r) => fmt(r.mau) },
    {
      key: 'signins',
      header: 'Sign-ins (30 d)',
      align: 'right',
      hideOnMobile: true,
      cell: (r) => fmt(r.mau * 11),
    },
    {
      key: 'share',
      header: 'Share',
      align: 'right',
      cell: (r) => (
        <span className='inline-flex items-center gap-4'>
          <span className='inline-block h-1 w-14 overflow-hidden rounded-[2px] bg-secondary'>
            <i
              className='block h-full bg-brand'
              style={{ width: `${((r.mau / total) * 100).toFixed(0)}%` }}
            />
          </span>
          {Math.round((r.mau / total) * 100)}%
        </span>
      ),
    },
    {
      key: 'action',
      header: '',
      cell: (r) => (
        <span className='text-[12.5px] text-subtle'>{selected === r.id ? 'Shown' : 'Show'}</span>
      ),
    },
  ]
  return (
    <RowsTable
      columns={columns}
      rows={realms}
      rowKey={(r) => r.id}
      onRowClick={(r) => onSelect(r.id)}
      isSelected={(r) => r.id === selected}
    />
  )
}
