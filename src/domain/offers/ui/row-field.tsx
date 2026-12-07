import type { ReactNode } from 'react'

type RowFieldProps = { label: ReactNode; hint?: ReactNode; error?: ReactNode; children?: ReactNode }

export function RowField({ label, hint, error, children }: RowFieldProps) {
  return (
    <div className='grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-x-6 gap-y-2 py-2.5 max-sm:grid-cols-1'>
      <div className='grid gap-0.5'>
        <span className='text-13 font-medium'>{label}</span>
        {hint ? <span className='text-12-5 leading-5 text-subtle'>{hint}</span> : null}
      </div>
      <div className='grid gap-1.5'>
        {children}
        {error ? (
          <span role='alert' className='text-12-5 leading-5 text-er'>
            {error}
          </span>
        ) : null}
      </div>
    </div>
  )
}
