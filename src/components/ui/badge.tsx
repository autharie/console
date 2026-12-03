import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const badgeVariants = cva('inline-flex items-center whitespace-nowrap border', {
  variants: {
    variant: {
      default: 'border-border bg-surface text-muted-foreground',
      brand: 'border-brand-container bg-brand-soft text-brand',
      wa: 'border-transparent bg-wa-soft text-wa',
      er: 'border-transparent bg-er-soft text-er',
      ok: 'border-transparent bg-ok-soft text-ok',
    },
    size: {
      default: 'h-5 rounded-sm px-1.5 text-xs',
      lg: 'h-6 gap-1.5 rounded-[5px] px-2 text-13 font-medium',
    },
    dot: {
      true: 'after:size-[7px] after:rounded-full after:bg-current',
      false: '',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'default',
    dot: false,
  },
})

function Badge({
  className,
  variant,
  size,
  dot,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot='badge'
      className={cn(badgeVariants({ variant, size, dot }), className)}
      {...props}
    />
  )
}

export { Badge }
