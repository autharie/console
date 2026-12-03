import { cn } from '@/lib/utils'

export type Tone = 'success' | 'progress' | 'warning' | 'danger' | 'neutral' | 'accent'

const TONES: Record<Tone, { pill: string; dot: string }> = {
  success: { pill: 'border-ok/35 bg-ok-soft text-ok', dot: 'bg-ok' },
  progress: {
    pill: 'border-brand-container bg-brand-soft text-brand',
    dot: 'bg-brand animate-status-pulse',
  },
  warning: { pill: 'border-wa/35 bg-wa-soft text-wa', dot: 'bg-wa' },
  danger: { pill: 'border-er/35 bg-er-soft text-er', dot: 'bg-er' },
  neutral: { pill: 'border-border bg-background text-muted-foreground', dot: 'bg-subtle' },
  accent: { pill: 'border-brand-container bg-brand-soft text-brand', dot: 'bg-brand' },
}

export function StatusBadge({
  tone,
  children,
  dot = true,
  icon,
}: {
  tone: Tone
  children: React.ReactNode
  dot?: boolean
  icon?: React.ReactNode
}) {
  const { pill, dot: dotClass } = TONES[tone]

  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1.5 rounded-[5px] border px-2 text-13 font-medium',
        pill
      )}
    >
      {icon}
      {children}
      {dot && <span className={cn('size-[7px] rounded-full', dotClass)} />}
    </span>
  )
}
