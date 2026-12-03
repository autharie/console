import type { ReactNode } from 'react'

import { Icon } from '@/components/mockup/icons'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type OnboardingStepperProps = {
  steps: ReadonlyArray<{ title: string; description: string }>
  current: number
  pending: boolean
  children: ReactNode
  onBack: () => void
  onSignOut: () => void
  onNext: () => void
}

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

export function OnboardingStepper({
  steps,
  current,
  pending,
  children,
  onBack,
  onSignOut,
  onNext,
}: OnboardingStepperProps) {
  const last = current === steps.length - 1
  const step = steps[current]
  return (
    <div className='grid w-full gap-6 text-left'>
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
      <div className='grid gap-1'>
        <h2 className='m-0 text-lg font-medium'>{step.title}</h2>
        <p className='m-0 text-[13.5px] text-muted-foreground'>{step.description}</p>
      </div>
      <div className='grid gap-4'>{children}</div>
      <div className='flex items-center justify-between gap-2'>
        {current === 0 ? (
          <Button variant='ghost' onClick={onSignOut} disabled={pending}>
            Sign out
          </Button>
        ) : (
          <Button variant='ghost' onClick={onBack} disabled={pending}>
            Back
          </Button>
        )}
        <Button variant='pri' onClick={onNext} disabled={pending}>
          {last ? 'Create organisation' : 'Continue'}
        </Button>
      </div>
    </div>
  )
}
