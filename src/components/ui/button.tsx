import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const buttonVariants = cva(
  "focus-ring inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md border px-3 text-13 font-medium whitespace-nowrap transition-[background-color,color,border-color,box-shadow] duration-100 disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'border-border bg-background text-foreground hover:bg-muted',
        outline: 'border-border bg-background text-foreground hover:bg-muted',
        pri: 'border-primary bg-primary text-primary-foreground hover:border-primary-hover hover:bg-primary-hover',
        danger: 'border-er bg-er text-background hover:opacity-90',
        destructive: 'border-er bg-er text-background hover:opacity-90',
        outlineDanger: 'border-border bg-background text-er hover:bg-muted',
        ghost:
          'border-transparent bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground',
        secondary: 'border-transparent bg-secondary text-secondary-foreground hover:bg-track',
        link: 'h-auto border-transparent bg-transparent p-0 text-brand underline-offset-4 hover:text-brand-hover hover:underline',
      },
      size: {
        default: '',
        sm: 'h-7 px-2.5 text-12-5',
        lg: 'h-10 px-6',
        wide: 'h-10 w-full',
        icon: 'size-8 p-0',
        'sm-icon': 'size-7 p-0',
        'icon-sm': 'size-7 p-0',
        'icon-lg': 'size-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : 'button'

  return (
    <Comp
      data-slot='button'
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
