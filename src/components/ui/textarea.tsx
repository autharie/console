import * as React from 'react'

import { cn } from '@/lib/utils'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot='textarea'
      className={cn(
        'min-h-24 w-full resize-y rounded-md border border-border bg-background px-2.5 py-2 text-sm text-foreground transition-[border-color,box-shadow] duration-100 outline-none placeholder:text-placeholder hover:border-border-strong focus-visible:border-brand focus-visible:ring-[3px] focus-visible:ring-brand-soft disabled:cursor-not-allowed disabled:opacity-45 aria-invalid:border-er',
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
