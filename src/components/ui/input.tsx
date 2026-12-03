import * as React from 'react'

import { cn } from '@/lib/utils'

type InputProps = Omit<React.ComponentProps<'input'>, 'size'> & {
  size?: 'default' | 'sm'
}

function Input({ className, type, size = 'default', ...props }: InputProps) {
  return (
    <input
      type={type}
      data-slot='input'
      className={cn(
        'w-full min-w-0 rounded-md border border-border bg-background px-2.5 text-sm text-foreground transition-[border-color,box-shadow] duration-100 outline-none placeholder:text-placeholder hover:border-border-strong focus-visible:border-brand focus-visible:ring-[3px] focus-visible:ring-brand-soft disabled:cursor-not-allowed disabled:opacity-45 aria-invalid:border-er file:border-0 file:bg-transparent file:text-sm file:font-medium',
        size === 'sm' ? 'h-8' : 'h-9',
        className
      )}
      {...props}
    />
  )
}

export { Input }
