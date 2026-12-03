import { Loader2Icon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Icon } from './icons'
import { cn } from '@/lib/utils'

export type StatusTone = 'ok' | 'er' | 'wa' | 'in' | 'neutral'

const DOT: Record<StatusTone, string> = {
  neutral: 'before:bg-subtle before:ring-muted',
  ok: 'before:bg-ok before:ring-ok-soft',
  er: 'before:bg-er before:ring-er-soft',
  wa: 'before:bg-wa before:ring-wa-soft',
  in: 'before:animate-pulse before:bg-brand before:ring-brand-soft',
}

export function StatusDot({ tone, children }: { tone: StatusTone; children?: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-13 whitespace-nowrap',
        "before:size-2 before:flex-none before:rounded-full before:ring-[3px] before:content-['']",
        DOT[tone]
      )}
    >
      {children}
    </span>
  )
}

const BADGE: Record<StatusTone, string> = {
  neutral: 'border-border text-muted-foreground',
  wa: 'border-wa/35 bg-wa-soft text-wa',
  ok: 'border-ok/35 bg-ok-soft text-ok',
  er: 'border-er/35 bg-er-soft text-er',
  in: 'border-brand-container bg-brand-soft text-brand',
}

type StatusBadgeProps = { tone: StatusTone; loading?: boolean; children?: ReactNode }

export function StatusBadge({ tone, loading, children }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1.5 rounded-[5px] border px-2 text-13 font-medium',
        !loading && "after:size-[7px] after:rounded-full after:bg-current after:content-['']",
        BADGE[tone]
      )}
    >
      {children}
      {loading ? <Loader2Icon aria-hidden className='size-3 animate-spin' /> : null}
    </span>
  )
}

export type TagTone = 'br' | 'wa' | 'er' | 'ok'

const TAG: Record<TagTone | 'neutral', string> = {
  neutral: 'border-border bg-surface text-muted-foreground',
  br: 'border-brand-container bg-brand-soft text-brand',
  wa: 'border-transparent bg-wa-soft text-wa',
  er: 'border-transparent bg-er-soft text-er',
  ok: 'border-transparent bg-ok-soft text-ok',
}

type TagProps = {
  tone?: TagTone
  children?: ReactNode
  onRemove?: () => void
  removeLabel?: string
}

export function Tag({ tone, children, onRemove, removeLabel }: TagProps) {
  return (
    <span
      className={cn(
        'inline-flex h-5 items-center rounded-sm border px-1.5 text-xs whitespace-nowrap',
        onRemove && 'gap-0.5 pr-0.5',
        TAG[tone ?? 'neutral']
      )}
    >
      {children}
      {onRemove ? (
        <button
          type='button'
          onClick={onRemove}
          aria-label={removeLabel ?? 'Remove'}
          className='grid size-4 cursor-pointer place-items-center rounded-[3px] border-0 bg-transparent p-0 text-inherit hover:bg-brand-container'
        >
          <Icon name='x' className='size-3' />
        </button>
      ) : null}
    </span>
  )
}
