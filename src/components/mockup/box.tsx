import type { ReactNode } from 'react'

type BoxProps = { title?: ReactNode; actions?: ReactNode; children?: ReactNode }

export function Box({ title, actions, children }: BoxProps) {
  return (
    <section className='rounded-lg border border-border bg-background'>
      {title ? (
        <div className='flex min-h-12 flex-wrap items-center gap-2 border-b border-border px-4'>
          <h2 className='text-sm font-medium'>{title}</h2>
          <span className='flex-1' />
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  )
}
