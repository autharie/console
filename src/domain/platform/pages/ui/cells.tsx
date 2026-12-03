import type { ReactNode } from 'react'

import { StatusDot } from '@/components/mockup'
import type { StatusCode } from '@/domain/shared/types'
import { cn } from '@/lib/utils'

export function Status({ code, label }: { code: StatusCode; label: ReactNode }) {
  return <StatusDot tone={code}>{label}</StatusDot>
}

export function NameCell({
  name,
  sub,
  mono,
  subMono,
}: {
  name: ReactNode
  sub?: ReactNode
  mono?: boolean
  subMono?: boolean
}) {
  return (
    <>
      <span className={cn('font-medium', mono && 'font-mono text-[12.5px]')}>{name}</span>
      {sub ? (
        <span className={cn('block text-[12.5px]/[18px] text-subtle', subMono && 'font-mono')}>
          {sub}
        </span>
      ) : null}
    </>
  )
}

export const Mono = ({ children, muted }: { children: ReactNode; muted?: boolean }) => (
  <span className={cn('font-mono text-[12.5px]', muted && 'text-muted-foreground')}>
    {children}
  </span>
)

export const Muted = ({ children }: { children: ReactNode }) => (
  <span className='text-muted-foreground'>{children}</span>
)

export const Subtle = ({ children }: { children: ReactNode }) => (
  <span className='text-subtle'>{children}</span>
)

export const FlagKey = ({ children, large }: { children: ReactNode; large?: boolean }) => (
  <code
    className={cn(
      'rounded-sm bg-muted px-[5px] font-mono',
      large ? 'text-[length:inherit]' : 'py-px text-[12.5px]'
    )}
  >
    {children}
  </code>
)

export function BackLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type='button'
      onClick={onClick}
      className='cursor-pointer border-0 bg-transparent p-0 text-[13px] text-muted-foreground hover:text-brand'
    >
      {label}
    </button>
  )
}

export function DetailTitle({
  back,
  title,
  sub,
}: {
  back: ReactNode
  title: ReactNode
  sub: ReactNode
}) {
  return (
    <div>
      {back}
      <h1 className='mt-1 flex flex-wrap items-center gap-2.5 text-xl/7 font-medium'>{title}</h1>
      <p className='mt-1 max-w-[680px] text-[13px] text-muted-foreground'>{sub}</p>
    </div>
  )
}

export function DetailHeader({ title, actions }: { title: ReactNode; actions?: ReactNode }) {
  return (
    <div className='mb-5 flex flex-wrap items-start gap-4'>
      {title}
      {actions ? <div className='ml-auto flex flex-wrap gap-2 max-sm:ml-0'>{actions}</div> : null}
    </div>
  )
}

export function EmptyRow({ children }: { children: ReactNode }) {
  return <div className='px-5 py-8 text-center text-[13.5px] text-muted-foreground'>{children}</div>
}
