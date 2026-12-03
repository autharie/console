import type { ReactNode } from 'react'

export function EmptyState({ children }: { children?: ReactNode }) {
  return (
    <div className='px-5 py-8 text-center text-[13.5px] text-muted-foreground'>{children}</div>
  )
}
