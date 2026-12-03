import type { ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Segmented, type SegmentedOption } from '@/components/ui/segmented'
import { Icon } from './icons'

type SegmentedSlot<T extends string> = {
  value: T
  onValueChange: (value: T) => void
  options: ReadonlyArray<SegmentedOption<T>>
}

type SearchSlot = {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

type FilterBarProps<T extends string> = {
  search?: SearchSlot
  segmented?: SegmentedSlot<T>
  children?: ReactNode
  actions?: ReactNode
}

export function FilterBar<T extends string = string>({
  search,
  segmented,
  children,
  actions,
}: FilterBarProps<T>) {
  return (
    <div className='mb-3 flex flex-wrap items-center gap-2'>
      {search ? (
        <div className='relative w-64 max-w-full'>
          <Icon
            name='search'
            className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-subtle'
          />
          <Input
            value={search.value}
            onChange={(e) => search.onChange(e.target.value)}
            placeholder={search.placeholder ?? 'Search…'}
            aria-label={search.placeholder ?? 'Search'}
            className='pl-8'
          />
        </div>
      ) : null}
      {segmented ? <Segmented {...segmented} /> : null}
      {children}
      {actions ? <div className='ml-auto flex gap-2'>{actions}</div> : null}
    </div>
  )
}
