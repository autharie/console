import { Icon } from '@/components/mockup/icons'
import { cn } from '@/lib/utils'

function StepMarker({ index, current }: { index: number; current: number }) {
  const done = index < current
  const active = index === current
  return (
    <span
      className={cn(
        'grid size-6 shrink-0 place-items-center rounded-full border text-xs font-medium transition-colors',
        done && 'border-brand bg-brand text-on-brand',
        active && 'border-brand bg-brand-container text-brand',
        !done && !active && 'border-border bg-background text-subtle'
      )}
    >
      {done ? <Icon name='check' className='size-3.5' /> : index + 1}
    </span>
  )
}

type StepIndicatorProps = {
  steps: ReadonlyArray<{ title: string }>
  current: number
}

export function StepIndicator({ steps, current }: StepIndicatorProps) {
  return (
    <ol className='m-0 flex list-none items-center gap-2 p-0' aria-label='Progress'>
      {steps.map((s, i) => (
        <li
          key={s.title}
          aria-current={i === current ? 'step' : undefined}
          className={cn('flex items-center gap-2', i < steps.length - 1 && 'flex-1')}
        >
          <StepMarker index={i} current={current} />
          <span
            className={cn(
              'text-[13px] max-[480px]:hidden',
              i === current ? 'font-medium text-foreground' : 'text-subtle'
            )}
          >
            {s.title}
          </span>
          {i < steps.length - 1 ? (
            <span
              className={cn('h-px flex-1', i < current ? 'bg-brand' : 'bg-border')}
              aria-hidden
            />
          ) : null}
        </li>
      ))}
    </ol>
  )
}
