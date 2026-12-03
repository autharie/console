import { cn } from '@/lib/utils'

type OptionCardsProps<T extends string> = {
  options: ReadonlyArray<{ value: T; label?: string; hint: string }>
  value: T
  onChange: (value: T) => void
  label: string
}

export function OptionCards<T extends string>({
  options,
  value,
  onChange,
  label,
}: OptionCardsProps<T>) {
  return (
    <div role='group' aria-label={label} className='grid grid-cols-3 gap-2 max-sm:grid-cols-1'>
      {options.map((option) => {
        const on = option.value === value
        return (
          <button
            key={option.value}
            type='button'
            aria-pressed={on}
            onClick={() => onChange(option.value)}
            className={cn(
              'grid cursor-pointer gap-0.5 rounded-md border bg-background p-3 text-left hover:border-border-strong',
              on ? 'border-brand bg-brand-soft ring-1 ring-brand' : 'border-border'
            )}
          >
            <b className='font-medium'>{option.label ?? option.value}</b>
            <small className='text-12-5 leading-5 text-muted-foreground'>{option.hint}</small>
          </button>
        )
      })}
    </div>
  )
}
