import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { StepIndicator } from './step-indicator'

type OnboardingStepperProps = {
  steps: ReadonlyArray<{ title: string; description: string }>
  current: number
  pending: boolean
  children: ReactNode
  onBack: () => void
  onSignOut: () => void
  onNext: () => void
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
      <StepIndicator steps={steps} current={current} />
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
