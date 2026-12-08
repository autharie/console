import { Box, Chart, Tag } from '@/components/mockup'
import { Segmented } from '@/components/ui/segmented'
import { fD, fmt, type Pt } from '@/lib/seeded'

import type { UsageRange } from '../../types'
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
      key: 'share',
      header: 'Share',
      align: 'right',
      cell: (r) =>
        total === 0 ? (
          '-'
        ) : (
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
