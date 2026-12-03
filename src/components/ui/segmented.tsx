import * as React from 'react'

import { cn } from '@/lib/utils'

type SegmentedOption<T extends string> = {
  value: T
  label: React.ReactNode
  count?: React.ReactNode
  icon?: React.ReactNode
}

type SegmentedProps<T extends string> = Omit<React.ComponentProps<'div'>, 'onChange'> & {
  value: T
  onValueChange: (value: T) => void
  options: ReadonlyArray<SegmentedOption<T>>
  stretch?: boolean
}

function Segmented<T extends string>({
  value,
  onValueChange,
  options,
  stretch = false,
  className,
  ...props
}: SegmentedProps<T>) {
  return (
    <div
      role='group'
      data-slot='segmented'
      className={cn(
        'gap-0.5 rounded-md bg-muted p-0.5',
        stretch ? 'flex w-full' : 'inline-flex flex-wrap',
        className
      )}
      {...props}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type='button'
          aria-pressed={option.value === value}
          data-state={option.value === value ? 'on' : 'off'}
          onClick={() => onValueChange(option.value)}
          className={cn(
            'focus-ring inline-flex h-7 cursor-pointer items-center rounded-sm border-0 bg-transparent px-2.5 text-13 font-medium whitespace-nowrap text-muted-foreground transition-colors duration-100 data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-seg',
            option.icon !== undefined && 'gap-1.5',
            stretch && 'min-w-0 flex-1 justify-center'
          )}
        >
          {option.icon}
          {option.label}
          {option.count !== undefined && <span className='ml-1.5 text-subtle'>{option.count}</span>}
        </button>
      ))}
    </div>
  )
}

export { Segmented }
export type { SegmentedOption }
