import { Icon } from '@/components/mockup'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type SearchInputProps = {
  value: string
  onChange: (value: string) => void
  placeholder: string
  label: string
  className?: string
}

export function SearchInput({ value, onChange, placeholder, label, className }: SearchInputProps) {
  return (
    <label className={cn('relative min-w-[220px] flex-1', className)}>
      <Icon
        name='search'
        className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-subtle'
      />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className='h-8 pl-8'
      />
    </label>
  )
}
