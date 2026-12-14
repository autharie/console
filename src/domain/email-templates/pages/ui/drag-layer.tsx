import type { Rect } from '../../types'

export type GhostState = { label: string; x: number; y: number }

type DragLayerProps = { ghost: GhostState | null; indicator: Rect | null }

export function DragLayer({ ghost, indicator }: DragLayerProps) {
  if (!ghost) return null
  return (
    <>
      <div className='fixed inset-0 z-[78] cursor-grabbing select-none' />
      {indicator ? (
        <div
          className='pointer-events-none fixed z-[79] rounded-xs bg-brand shadow-[0_0_0_2px_var(--color-brand-soft)]'
          style={{
            left: indicator.x,
            top: indicator.y,
            width: indicator.w,
            height: indicator.h,
          }}
        />
      ) : null}
      <div
        className='pointer-events-none fixed z-80 max-w-[220px] truncate rounded-md border border-brand bg-background px-2.5 py-1 text-[12.5px] font-medium text-brand shadow-pop'
        style={{ left: ghost.x + 12, top: ghost.y + 12 }}
      >
        {ghost.label}
      </div>
    </>
  )
}
