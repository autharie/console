import type { ReactNode } from 'react'

import { Icon } from '@/components/mockup'
import { Button } from '@/components/ui/button'

type CredentialRowProps = {
  label: string
  value: string
  helper: string
  tag?: ReactNode
  actions: ReactNode
  valueClassName?: string
  bordered?: boolean
}

export function CredentialRow({
  label,
  value,
  helper,
  tag,
  actions,
  valueClassName,
  bordered,
}: CredentialRowProps) {
  return (
    <div
      className={`grid grid-cols-1 gap-x-4 gap-y-1.5 px-5 py-3 sm:grid-cols-[168px_minmax(0,1fr)_auto] sm:items-center ${bordered ? 'border-b border-border' : ''}`}
    >
      <div className='min-w-0'>
        <div className='flex items-center gap-2'>
          <span className='text-13 font-medium'>{label}</span>
          {tag}
        </div>
        <p className='text-12-5 leading-4 text-muted-foreground'>{helper}</p>
      </div>
      <code
        className={`min-w-0 truncate rounded-lg bg-muted px-3 py-2 font-mono text-[13px] ${valueClassName ?? ''}`}
      >
        {value}
      </code>
      <div className='flex items-center gap-2'>{actions}</div>
    </div>
  )
}

export function CopyAction({
  label,
  value,
  onCopied,
}: {
  label: string
  value: string
  onCopied: () => void
}) {
  return (
    <Button
      type='button'
      aria-label={`Copy ${label}`}
      onClick={() => {
        void navigator.clipboard?.writeText(value)
        onCopied()
      }}
    >
      <Icon name='copy' className='size-3.5' />
      Copy
    </Button>
  )
}
