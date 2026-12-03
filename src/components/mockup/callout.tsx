import type { ReactNode } from 'react'
import { Icon, type IconName } from './icons'
import { cn } from '@/lib/utils'

export type CalloutTone = 'er' | 'wa' | 'ok' | 'in' | 'neutral'

const TONE: Record<CalloutTone, { box: string; icon: string }> = {
  neutral: { box: 'border-border bg-surface', icon: '' },
  er: { box: 'border-er/30 bg-er-soft', icon: 'text-er' },
  wa: { box: 'border-wa/30 bg-wa-soft', icon: 'text-wa' },
  ok: { box: 'border-ok/30 bg-ok-soft', icon: 'text-ok' },
  in: { box: 'border-border bg-surface', icon: 'text-info' },
}

type CalloutProps = {
  tone: CalloutTone
  icon: IconName
  children?: ReactNode
  actions?: ReactNode
  className?: string
}

export function Callout({ tone, icon, children, actions, className }: CalloutProps) {
  const t = TONE[tone]
  return (
    <div
      className={cn(
        'flex flex-wrap items-start gap-2.5 rounded-md border px-3 py-2.5 text-[13px]',
        t.box,
        className
      )}
    >
      <Icon name={icon} className={cn('mt-0.5 size-4', t.icon)} />
      <div className='flex-1'>
        {children}
        {actions ? <div className='mt-2 flex flex-wrap gap-2'>{actions}</div> : null}
      </div>
    </div>
  )
}
