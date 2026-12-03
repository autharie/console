import * as React from 'react'

import { cn } from '@/lib/utils'

type CheckboxProps = Omit<React.ComponentProps<'input'>, 'type'> & {
  onCheckedChange?: (checked: boolean) => void
}

function Checkbox({ className, onChange, onCheckedChange, ...props }: CheckboxProps) {
  return (
    <input
      type='checkbox'
      data-slot='checkbox'
      className={cn(
        'focus-ring mt-[3px] mr-[3px] mb-[3px] ml-1 size-[13px] shrink-0 cursor-pointer accent-brand disabled:cursor-not-allowed disabled:opacity-45',
        className
      )}
      onChange={(event) => {
        onChange?.(event)
        onCheckedChange?.(event.target.checked)
      }}
      {...props}
    />
  )
}

export { Checkbox }
