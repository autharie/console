import type { ReactNode } from 'react'

import type { Edge } from './edge'

import { cn } from '@/lib/utils'

const EDGE: Record<Edge, string> = {
  center: 'left-1/2 -translate-x-1/2',
  left: 'left-0',
  right: 'right-0',
}

export function HoverTip({ text, edge = 'center' }: { text: ReactNode; edge?: Edge }) {
  return (
    <span
      role='tooltip'
      className={cn(
        'pointer-events-none absolute bottom-[calc(100%+6px)] z-[5] hidden rounded-sm bg-foreground px-2 py-1.5 text-xs/4 font-normal whitespace-nowrap text-background group-hover:block',
        EDGE[edge]
      )}
    >
      {text}
    </span>
  )
}
