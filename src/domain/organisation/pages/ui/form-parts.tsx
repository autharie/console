import type { ComponentProps, ReactNode } from 'react'

import { Field } from '@/components/mockup'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

import type { Choice } from '../../lib/choices'

type FormInputProps = Omit<ComponentProps<typeof Input>, 'onChange'> & {
  label: string
  hint?: ReactNode
  error?: string
  onValueChange: (value: string) => void
}

export function FormInput({ label, hint, error, onValueChange, ...props }: FormInputProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      <Input
        aria-label={label}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onValueChange(e.target.value)}
        {...props}
      />
    </Field>
  )
}

type FormTextareaProps = {
  label: string
  value: string
  placeholder?: string
  hint?: ReactNode
  error?: string
  onValueChange: (value: string) => void
}

export function FormTextarea({ label, hint, error, onValueChange, ...props }: FormTextareaProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      <Textarea
        aria-label={label}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onValueChange(e.target.value)}
        {...props}
      />
    </Field>
  )
}

type SelectInputProps = {
  label: string
  value: string
  choices: ReadonlyArray<Choice>
  onValueChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
  className?: string
  contentClassName?: string
}

export function SelectInput({
  label,
  value,
  choices,
  onValueChange,
  placeholder,
  disabled,
  invalid,
  className,
  contentClassName,
}: SelectInputProps) {
  return (
    <Select value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectTrigger aria-label={label} aria-invalid={invalid} className={className}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className={contentClassName}>
        {choices.map((c) => (
          <SelectItem key={c.value} value={c.value}>
            {c.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

type FormSelectProps = Omit<SelectInputProps, 'invalid' | 'className'> & {
  hint?: ReactNode
  error?: string
}

export function FormSelect({ hint, error, ...props }: FormSelectProps) {
  return (
    <Field label={props.label} hint={hint} error={error}>
      <SelectInput {...props} invalid={Boolean(error)} />
    </Field>
  )
}

export type OptionCard = {
  value: string
  title: string
  hint?: ReactNode
  mono?: string
  disabled?: boolean
}

type OptionCardsProps = {
  label?: string
  options: ReadonlyArray<OptionCard>
  value: string
  onValueChange: (value: string) => void
  columns?: 2 | 3
}

export function OptionCards({
  label,
  options,
  value,
  onValueChange,
  columns = 3,
}: OptionCardsProps) {
  const grid = (
    <div
      className={cn('grid gap-2 max-sm:grid-cols-1', columns === 2 ? 'grid-cols-2' : 'grid-cols-3')}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type='button'
          aria-pressed={o.value === value}
          disabled={o.disabled}
          onClick={() => onValueChange(o.value)}
          className={cn(
            'grid cursor-pointer gap-0.5 rounded-md border border-border bg-background p-3 text-left hover:border-border-strong disabled:cursor-not-allowed disabled:bg-surface disabled:text-subtle disabled:hover:border-border',
            o.value === value && 'border-brand bg-brand-soft shadow-[0_0_0_1px_var(--brand)]'
          )}
        >
          <b className='font-medium'>{o.title}</b>
          {o.hint ? (
            <small className='text-12-5 leading-5 text-muted-foreground'>{o.hint}</small>
          ) : null}
          {o.mono ? (
            <small className='font-mono text-12-5 leading-5 text-muted-foreground'>{o.mono}</small>
          ) : null}
        </button>
      ))}
    </div>
  )
  return label ? <Field label={label}>{grid}</Field> : grid
}

type ToggleRowProps = { label: string; checked: boolean; onCheckedChange: (value: boolean) => void }

export function ToggleRow({ label, checked, onCheckedChange }: ToggleRowProps) {
  return (
    <div className='flex min-h-11 items-center gap-3 border-b border-border px-4 text-[13.5px] last:border-b-0'>
      <span className='flex-1'>{label}</span>
      <Switch checked={checked} onCheckedChange={onCheckedChange} aria-label={label} />
    </div>
  )
}
