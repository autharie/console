import type { ReactNode } from 'react'

type SettingRowProps = { title: ReactNode; detail?: ReactNode; children?: ReactNode }

export function SettingRow({ title, detail, children }: SettingRowProps) {
  return (
    <div className='flex items-center gap-4 border-b border-border px-4 py-3.5 last:border-b-0'>
      <span className='flex-1'>
        {title}
        {detail ? <span className='block text-[12.5px] text-subtle'>{detail}</span> : null}
      </span>
      {children}
    </div>
  )
}
