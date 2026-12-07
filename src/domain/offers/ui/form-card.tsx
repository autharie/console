import type { ReactNode } from 'react'

type FormCardProps = { title?: string; description?: string; children: ReactNode }

export function FormCard({ title, description, children }: FormCardProps) {
  return (
    <section className='mb-4 rounded-lg border border-border bg-background px-4 py-3'>
      {title ? (
        <header className='pt-1 pb-1'>
          <h3 className='m-0 text-sm font-medium'>{title}</h3>
          {description ? (
            <p className='m-0 text-12-5 leading-5 text-subtle'>{description}</p>
          ) : null}
        </header>
      ) : null}
      {children}
    </section>
  )
}
