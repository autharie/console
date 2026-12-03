import { Field } from '@/components/mockup'
import { cn } from '@/lib/utils'

export type OptionCard = { value: string; title: string; detail?: string; disabled?: boolean }

type OptionCardsProps = {
  label: string
  value: string
  options: OptionCard[]
  onChange: (value: string) => void
}

export function OptionCards({ label, value, options, onChange }: OptionCardsProps) {
  const cols = options.length === 4 ? 2 : Math.min(options.length, 3)
  return (
    <Field label={label}>
      <div
        role='group'
        aria-label={label}
        className={cn(
          'grid gap-2 max-sm:grid-cols-1',
          cols === 2 ? 'grid-cols-2' : cols === 3 ? 'grid-cols-3' : 'grid-cols-1'
        )}
      >
        {options.map((o) => {
          const on = o.value === value
          return (
            <button
              key={o.value}
              type='button'
              aria-pressed={on}
              disabled={o.disabled}
              onClick={() => onChange(o.value)}
              className={cn(
                'focus-ring grid cursor-pointer gap-0.5 disabled:cursor-not-allowed disabled:opacity-50 rounded-md border border-border bg-background p-3 text-left hover:border-border-strong',
                on && 'border-brand bg-brand-soft'
              )}
            >
              <b className='text-[13.5px] font-medium'>{o.title}</b>
              {o.detail ? (
                <small className='text-[12.5px] text-muted-foreground'>{o.detail}</small>
              ) : null}
            </button>
          )
        })}
      </div>
    </Field>
  )
}
