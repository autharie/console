import type { MouseEvent, ReactNode } from 'react'

import { Segmented } from '@/components/ui/segmented'
import { cn } from '@/lib/utils'

import type { Pane } from '../../types'

const PANES = [
  { value: 'left', label: 'Blocks' },
  { value: 'canvas', label: 'Email' },
  { value: 'right', label: 'Settings' },
] as const

type BuilderLayoutProps = {
  pane: Pane
  preview: boolean
  top: ReactNode
  left: ReactNode
  canvas: ReactNode
  right: ReactNode
  canvasRef: (element: HTMLElement | null) => void
  onPane: (pane: Pane) => void
  onCanvasClick: (event: MouseEvent<HTMLElement>) => void
}

export function BuilderLayout({
  pane,
  preview,
  top,
  left,
  canvas,
  right,
  canvasRef,
  onPane,
  onCanvasClick,
}: BuilderLayoutProps) {
  const active: Pane = preview ? 'canvas' : pane
  const side = (name: Pane) =>
    cn(
      'overflow-y-auto max-[900px]:border-0',
      active === name ? 'max-[900px]:block' : 'max-[900px]:hidden',
      preview && 'hidden'
    )
  return (
    <div className='flex h-full flex-col bg-background'>
      {top}
      <div className='hidden border-b border-border bg-surface px-4 py-2 max-[900px]:block'>
        <Segmented
          className='flex [&>button]:flex-1'
          value={active}
          onValueChange={onPane}
          options={PANES}
        />
      </div>
      <div
        className={cn(
          'grid min-h-0 flex-1 grid-cols-[272px_minmax(0,1fr)_304px] max-[900px]:grid-cols-[minmax(0,1fr)]',
          preview && 'grid-cols-[minmax(0,1fr)]'
        )}
      >
        <aside className={cn(side('left'), 'border-r border-border')}>{left}</aside>
        <main
          ref={canvasRef}
          onClick={onCanvasClick}
          className={cn(
            'relative overflow-auto bg-muted',
            active !== 'canvas' && 'max-[900px]:hidden'
          )}
        >
          {canvas}
        </main>
        <aside className={cn(side('right'), 'border-l border-border')}>{right}</aside>
      </div>
    </div>
  )
}
