import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type BoxProps = { title?: ReactNode; actions?: ReactNode; pad?: boolean; children?: ReactNode }

export function Pad({ className, children }: { className?: string; children?: ReactNode }) {
  return <div className={cn('p-4 [&>button]:h-9 [&>div>button]:h-9', className)}>{children}</div>
}

export function Box({ title, actions, pad, children }: BoxProps) {
  return (
    <section className='rounded-lg border border-border bg-background'>
      {title ? (
        <div className='flex min-h-12 flex-wrap items-center gap-2 border-b border-border px-4 py-2'>
          <h2 className='text-sm font-medium'>{title}</h2>
          <span className='flex-1' />
          {actions}
        </div>
      ) : null}
      {pad ? <Pad>{children}</Pad> : children}
    </section>
  )
}
