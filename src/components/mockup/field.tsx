import type { ReactNode } from 'react'

type FieldProps = { label: ReactNode; hint?: ReactNode; error?: ReactNode; children?: ReactNode }

export function Field({ label, hint, error, children }: FieldProps) {
  return (
    <div className='mb-4 grid gap-1.5'>
      <span className='text-13 font-medium'>{label}</span>
      {children}
      {error ? (
        <span role='alert' className='text-12-5 leading-5 text-er'>
          {error}
        </span>
      ) : hint ? (
        <span className='text-12-5 leading-5 text-subtle'>{hint}</span>
      ) : null}
    </div>
  )
}
