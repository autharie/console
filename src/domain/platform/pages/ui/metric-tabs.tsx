import { cn } from '@/lib/utils'

export type MetricTab = {
  key: string
  label: string
  value: string
  delta: number | null
  good: boolean
}

export function MetricTabs({
  items,
  active,
  onSelect,
  six,
}: {
  items: MetricTab[]
  active: string
  onSelect: (key: string) => void
  six?: boolean
}) {
  return (
    <div
      role='tablist'
      className={cn(
        'grid border-b border-border',
        six ? 'grid-cols-6 max-lg:grid-cols-3 max-sm:grid-cols-2' : 'grid-cols-4 max-lg:grid-cols-2'
      )}
    >
      {items.map((m) => (
        <button
          key={m.key}
          type='button'
          role='tab'
          aria-selected={m.key === active}
          onClick={() => onSelect(m.key)}
          className={cn(
            'cursor-pointer border-0 border-r border-border bg-transparent px-4 py-3.5 text-left shadow-[inset_0_2px_0_transparent] last:border-r-0 hover:bg-surface max-lg:border-b',
            m.key === active && 'bg-surface shadow-[inset_0_2px_0_var(--color-brand)]'
          )}
        >
          <small className='block text-[13px] text-muted-foreground'>{m.label}</small>
          <b
            className={cn(
              'block font-medium tabular-nums',
              six ? 'text-xl/[30px]' : 'text-[22px]/[30px]'
            )}
          >
            {m.value}
          </b>
          {m.delta === null ? (
            <em className='text-[12.5px] text-subtle not-italic'>no previous data</em>
          ) : (
            <>
              <em className={cn('text-[12.5px] not-italic', m.good ? 'text-ok' : 'text-er')}>
                {m.delta < 0 ? '↘' : '↗'} {Math.abs(m.delta)}%
              </em>{' '}
              <em className='text-[12.5px] text-subtle not-italic'>vs previous</em>
            </>
          )}
        </button>
      ))}
    </div>
  )
}
