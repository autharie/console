import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function CodeChip({ className, ...props }: ComponentProps<'code'>) {
  return (
    <code
      className={cn(
        'rounded-[4px] bg-muted px-[5px] py-px font-mono text-12-5 leading-5',
        className
      )}
      {...props}
    />
  )
}
