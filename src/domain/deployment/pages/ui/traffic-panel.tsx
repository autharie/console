import { Box, Chart } from '@/components/mockup'
import { Segmented } from '@/components/ui/segmented'
import { cn } from '@/lib/utils'
import { short, type Pt } from '@/lib/seeded'

import type { Metric, MetricKey, TrafficRange } from '../../types'

const RANGES: TrafficRange[] = ['24h', '7d', '30d']

type TrafficPanelProps = {
  metrics: Metric[]
  range: TrafficRange
  metric: MetricKey
  points: Pt[]
  unit: string
  labelAxis: (t: Date) => string
  labelFull: (t: Date) => string
  onRange: (range: TrafficRange) => void
  onMetric: (metric: MetricKey) => void
}

export function TrafficPanel({
  metrics,
  range,
  metric,
  points,
  unit,
  labelAxis,
  labelFull,
  onRange,
  onMetric,
}: TrafficPanelProps) {
  return (
    <Box
      title='Traffic'
      actions={
        <Segmented
          value={range}
          onValueChange={onRange}
          options={RANGES.map((r) => ({ value: r, label: r }))}
        />
      }
    >
      <div role='tablist' className='grid grid-cols-4 border-b border-border max-sm:grid-cols-2'>
        {metrics.map((m) => {
          const { value, delta } = m.byRange[range]
          const on = metric === m.key
          return (
            <button
              key={m.key}
              type='button'
              role='tab'
              aria-selected={on}
              onClick={() => onMetric(m.key)}
              className={cn(
                'cursor-pointer border-0 border-r border-border bg-transparent px-4 py-3.5 text-left shadow-[inset_0_2px_0_transparent] last:border-r-0 hover:bg-surface max-sm:nth-2:border-r-0 max-sm:nth-[-n+2]:border-b',
                on && 'bg-surface shadow-[inset_0_2px_0_var(--brand)]'
              )}
            >
              <small className='block text-[13px] text-muted-foreground'>{m.label}</small>
              <b className='block text-[22px]/[30px] font-medium tabular-nums'>{short(value)}</b>
              <em className={cn('text-[12.5px] not-italic', delta < 0 ? 'text-er' : 'text-ok')}>
                {delta < 0 ? '↘' : '↗'} {Math.abs(delta)}%
              </em>{' '}
              <em className='text-[12.5px] text-subtle not-italic'>vs previous {range}</em>
            </button>
          )
        })}
      </div>
      <Chart pts={points} unit={unit} lab={labelAxis} full={labelFull} className='mx-2 mt-3 mb-2' />
    </Box>
  )
}
