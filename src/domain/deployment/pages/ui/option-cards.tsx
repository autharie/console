import { Field } from '@/components/mockup'
import { cn } from '@/lib/utils'

export type OptionCard = { value: string; title: string; detail?: string; disabled?: boolean }

type OptionCardsProps = {
  label: string
  hint?: string
  value: string
  options: OptionCard[]
  onChange: (value: string) => void
}

type MultiOptionCardsProps = {
  label: string
  hint?: string
  values: ReadonlyArray<string>
  options: OptionCard[]
  onChange: (values: string[]) => void
}

function Cards({
  label,
  hint,
  options,
  isOn,
  onPick,
}: {
  label: string
  hint?: string
  options: OptionCard[]
  isOn: (value: string) => boolean
  onPick: (value: string) => void
}) {
  const cols = options.length === 4 ? 2 : Math.min(options.length, 3)
  return (
    <Field label={label} hint={hint}>
      <div
        role='group'
        aria-label={label}
        className={cn(
          'grid gap-2 max-sm:grid-cols-1',
          cols === 2 ? 'grid-cols-2' : cols === 3 ? 'grid-cols-3' : 'grid-cols-1'
        )}
      >
        {options.map((o) => {
          const on = isOn(o.value)
          return (
            <button
              key={o.value}
              type='button'
              aria-pressed={on}
              disabled={o.disabled}
              onClick={() => onPick(o.value)}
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

export function OptionCards({ label, hint, value, options, onChange }: OptionCardsProps) {
  return (
    <Cards
      label={label}
      hint={hint}
      options={options}
      isOn={(candidate) => candidate === value}
      onPick={onChange}
    />
  )
}

/** The same cards, for a choice of several: each one toggles on its own. */
export function MultiOptionCards({
  label,
  hint,
  values,
  options,
  onChange,
}: MultiOptionCardsProps) {
  return (
    <Cards
      label={label}
      hint={hint}
      options={options}
      isOn={(candidate) => values.includes(candidate)}
      onPick={(picked) =>
        onChange(values.includes(picked) ? values.filter((v) => v !== picked) : [...values, picked])
      }
    />
  )
}
