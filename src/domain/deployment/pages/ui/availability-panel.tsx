import { Box, Icon } from '@/components/mockup'
import { cn } from '@/lib/utils'

import type { UptimeDay } from '../../types'
import { edgeOf } from './edge'
import { HoverTip } from './hover-tip'

const BAR: Record<UptimeDay['status'], string> = {
  ok: 'bg-ok',
  wa: 'bg-wa',
  er: 'bg-er',
}

const SUMMARY = [
  { label: 'Uptime, 90 days', value: '99.98%' },
  { label: 'Days with incidents', value: '2' },
  { label: 'Total downtime', value: '14 min' },
]

export function AvailabilityPanel({ days }: { days: UptimeDay[] }) {
  return (
    <Box
      title='Availability'
      actions={
        <span className='text-[12.5px] text-subtle max-sm:hidden'>
          Checked every minute from the control plane
        </span>
      }
    >
      <div className='grid grid-cols-3 gap-4 px-4 pt-4'>
        {SUMMARY.map((s) => (
          <div key={s.label}>
            <small className='text-[13px] text-muted-foreground'>{s.label}</small>
            <b className='block text-[22px]/[30px] font-medium tabular-nums max-sm:text-lg'>
              {s.value}
            </b>
          </div>
        ))}
      </div>
      <div className='mx-4 mt-4 mb-2 flex h-10 gap-0.5'>
        {days.map((d, i) => (
          <span
            key={i}
            className={cn(
              'group relative flex-1 rounded-[1px] hover:opacity-65 max-sm:nth-[-n+45]:hidden',
              BAR[d.status]
            )}
          >
            <HoverTip text={`${d.date} · ${d.note}`} edge={edgeOf(i, days.length, 8)} />
          </span>
        ))}
      </div>
      <div className='mx-4 flex justify-between text-[12.5px] text-subtle'>
        <span className='max-sm:hidden'>90 days ago</span>
        <span className='hidden max-sm:inline'>45 days ago</span>
        <span>Today</span>
      </div>
      <div className='flex flex-wrap gap-x-[18px] gap-y-2 px-4 pt-3.5 pb-4 text-[13px] text-muted-foreground'>
        <span className='inline-flex items-center gap-1.5 whitespace-nowrap'>
          <Icon name='okc' className='text-ok' />
          Operational
        </span>
        <span className='inline-flex items-center gap-1.5 whitespace-nowrap'>
          <Icon name='tri' className='text-wa' />
          Degraded
        </span>
        <span className='inline-flex items-center gap-1.5 whitespace-nowrap'>
          <Icon name='xc' className='text-er' />
          Down
        </span>
        <span className='inline-flex items-center gap-1.5 whitespace-nowrap'>
          <svg
            className='size-4 shrink-0'
            viewBox='0 0 24 24'
            fill='none'
            stroke='currentColor'
            strokeWidth='1.8'
            strokeDasharray='3 3'
          >
            <circle cx='12' cy='12' r='9' />
          </svg>
          No data
        </span>
      </div>
    </Box>
  )
}
