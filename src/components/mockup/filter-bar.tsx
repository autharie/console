import type { ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Segmented, type SegmentedOption } from '@/components/ui/segmented'
import { cn } from '@/lib/utils'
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
  className?: string
}

type FilterBarProps<T extends string> = {
  search?: SearchSlot
  segmented?: SegmentedSlot<T>
  children?: ReactNode
  actions?: ReactNode
}

type SearchInputProps = SearchSlot

export function SearchInput({ value, onChange, placeholder, className }: SearchInputProps) {
  return (
    <div className={cn('relative w-[min(280px,100%)]', className)}>
      <Icon
        name='search'
        className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-subtle'
      />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? 'Search…'}
        aria-label={placeholder ?? 'Search'}
        size='sm'
        className='pl-8'
      />
    </div>
  )
}

export function FilterBar<T extends string = string>({
  search,
  segmented,
  children,
  actions,
}: FilterBarProps<T>) {
  return (
    <div className='mb-3 flex flex-wrap items-center gap-2'>
      {search ? <SearchInput {...search} /> : null}
      {segmented ? <Segmented {...segmented} /> : null}
      {children}
      {actions ? <div className='ml-auto flex gap-2'>{actions}</div> : null}
    </div>
  )
}
