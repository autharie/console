import type { ReactNode } from 'react'

type HeadProps = { title: ReactNode; description?: ReactNode; actions?: ReactNode }

export function PageHeader({ title, description, actions }: HeadProps) {
  return (
    <div className='mb-5 flex flex-wrap items-start gap-4'>
      <div>
        <h1 className='flex flex-wrap items-center gap-2.5 text-xl/7 font-medium'>{title}</h1>
        {description ? (
          <p className='mt-1 max-w-[680px] text-[13px] text-muted-foreground'>{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className='ml-auto flex flex-wrap gap-2 max-sm:ml-0'>{actions}</div>
      ) : null}
    </div>
  )
}

export function SectionTitle({ title, description, actions }: HeadProps) {
  return (
    <div className='mt-7 mb-3 flex flex-wrap items-center gap-3'>
      <h2 className='text-[15px] font-medium'>{title}</h2>
      {actions ? <div className='ml-auto flex gap-2'>{actions}</div> : null}
      {description ? (
        <p className='w-full text-[13px] text-muted-foreground'>{description}</p>
      ) : null}
    </div>
  )
}
