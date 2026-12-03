import * as React from 'react'

import { cn } from '@/lib/utils'

function Slider({ className, ...props }: Omit<React.ComponentProps<'input'>, 'type'>) {
  return (
    <input
      type='range'
      data-slot='slider'
      className={cn(
        'focus-ring w-full cursor-pointer accent-brand-fixed disabled:cursor-not-allowed disabled:opacity-45',
        className
      )}
      {...props}
    />
  )
}

export { Slider }
