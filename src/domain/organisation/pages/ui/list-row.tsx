import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export function ListRows({ children }: { children: ReactNode }) {
  return <ul className='m-0 list-none p-0'>{children}</ul>
}

export function ListRow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <li
      className={cn(
        'flex items-center gap-3 border-b border-border px-4 py-3 text-[13.5px] last:border-b-0',
        className
      )}
    >
      {children}
    </li>
  )
}

export function RowText({ name, sub }: { name: ReactNode; sub?: ReactNode }) {
  return (
    <span className='min-w-0 flex-1'>
      <span className='block font-medium'>{name}</span>
      {sub ? <span className='block text-[12.5px] text-subtle'>{sub}</span> : null}
    </span>
  )
}
