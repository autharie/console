import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Kbd({ className, ...props }: ComponentProps<'kbd'>) {
  return (
    <kbd
      className={cn(
        'ml-auto rounded-[4px] border border-border bg-surface px-1 font-mono text-[11px] leading-[18px] text-muted-foreground',
        className
      )}
      {...props}
    />
  )
}
