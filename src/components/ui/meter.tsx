import { cn } from '@/lib/utils'

export function Meter({ percent, className }: { percent: number; className?: string }) {
  const value = Math.min(100, Math.max(0, percent))
  const tone = value >= 90 ? 'bg-er' : value >= 75 ? 'bg-wa' : 'bg-brand'

  return (
    <div
      className={cn('h-1 w-full overflow-hidden rounded-xs bg-secondary', className)}
      role='progressbar'
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={cn('h-full transition-[width]', tone)} style={{ width: `${value}%` }} />
    </div>
  )
}
