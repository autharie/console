import type { ReactNode } from 'react'

import { Field, Icon } from '@/components/mockup'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

type TextFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  hint?: ReactNode
  placeholder?: string
  type?: string
  suffix?: string
  inputMode?: 'numeric'
}

export function TextField({
  label,
  value,
  onChange,
  error,
  hint,
  placeholder,
  type,
  suffix,
  inputMode,
}: TextFieldProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      <div className='relative'>
        <Input
          aria-label={label}
          aria-invalid={error ? true : undefined}
          type={type}
          inputMode={inputMode}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={suffix ? 'pr-9' : undefined}
        />
        {suffix ? (
          <span className='pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[13px] text-subtle'>
            {suffix}
          </span>
        ) : null}
      </div>
    </Field>
  )
}

type TextAreaFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  hint?: ReactNode
  placeholder?: string
  rows?: number
}

export function TextAreaField({
  label,
  value,
  onChange,
  error,
  hint,
  placeholder,
  rows = 3,
}: TextAreaFieldProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      <Textarea
        aria-label={label}
        aria-invalid={error ? true : undefined}
        rows={rows}
        placeholder={placeholder}
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className='font-mono text-12-5'
      />
    </Field>
  )
}

type SelectFieldProps = {
  label: string
  value: string
  options: ReadonlyArray<readonly [string, string]>
  onChange: (value: string) => void
  hint?: ReactNode
}

export function SelectField({ label, value, options, onChange, hint }: SelectFieldProps) {
  return (
    <Field label={label} hint={hint}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(([v, l]) => (
            <SelectItem key={v} value={v}>
              {l}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

type OptionCardsProps<T extends string> = {
  label: string
  value: T
  options: ReadonlyArray<{ value: T; label: string; hint: string }>
  onChange: (value: T) => void
}

export function OptionCards<T extends string>({
  label,
  value,
  options,
  onChange,
}: OptionCardsProps<T>) {
  return (
    <Field label={label}>
      <div
        role='group'
        aria-label={label}
        className={cn(
          'grid gap-2 max-sm:grid-cols-1',
          options.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
        )}
      >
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
              <b className='font-medium'>{option.label}</b>
              <small className='text-12-5 leading-5 text-muted-foreground'>{option.hint}</small>
            </button>
          )
        })}
      </div>
    </Field>
  )
}

type ChipPickerProps = {
  label: string
  options: ReadonlyArray<string>
  value: ReadonlyArray<string>
  onChange: (value: string[]) => void
  hint?: ReactNode
  error?: string
  labelOf?: (option: string) => string
}

export function ChipPicker({
  label,
  options,
  value,
  onChange,
  hint,
  error,
  labelOf,
}: ChipPickerProps) {
  const toggle = (option: string) =>
    onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option])
  return (
    <Field label={label} hint={hint} error={error}>
      <div role='group' aria-label={label} className='flex flex-wrap gap-1.5'>
        {options.map((option) => {
          const on = value.includes(option)
          return (
            <button
              key={option}
              type='button'
              aria-pressed={on}
              title={labelOf ? option : undefined}
              onClick={() => toggle(option)}
              className={cn(
                'inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-12-5 leading-5 transition-colors duration-100 hover:border-border-strong',
                !labelOf && 'font-mono',
                on
                  ? 'border-brand-container bg-brand-soft text-brand'
                  : 'border-border bg-background text-muted-foreground'
              )}
            >
              {on ? <Icon name='check' className='size-[13px]' /> : null}
              {labelOf ? labelOf(option) : option}
            </button>
          )
        })}
      </div>
    </Field>
  )
}

type SwitchRowProps = {
  label: string
  sub?: ReactNode
  checked: boolean
  onChange: (checked: boolean) => void
}

export function SwitchRow({ label, sub, checked, onChange }: SwitchRowProps) {
  return (
    <div className='flex items-center gap-4 border-b border-border px-4 py-3.5 last:border-b-0'>
      <span className='flex-1'>
        {label}
        {sub ? <span className='block text-12-5 leading-5 text-subtle'>{sub}</span> : null}
      </span>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

export function SwitchBox({ children }: { children: ReactNode }) {
  return <div className='rounded-lg border border-border bg-background'>{children}</div>
}

export function CodeKey({ children }: { children: ReactNode }) {
  return (
    <code className='rounded-sm bg-muted px-[5px] py-px font-mono text-12-5 leading-5'>
      {children}
    </code>
  )
}

export function CodeBlock({ children, flat }: { children: ReactNode; flat?: boolean }) {
  return (
    <pre
      className={cn(
        'm-0 overflow-x-auto border border-border bg-surface px-4 py-3.5 font-mono text-12-5 leading-5/[1.7] whitespace-pre',
        flat ? 'rounded-b-md border-t-0' : 'rounded-md'
      )}
    >
      {children}
    </pre>
  )
}

export function Sub({ children, mono }: { children: ReactNode; mono?: boolean }) {
  return (
    <span
      className={cn(
        'block text-12-5 leading-5/[18px] text-subtle',
        mono && 'font-mono [overflow-wrap:anywhere]'
      )}
    >
      {children}
    </span>
  )
}

export function Muted({ children }: { children: ReactNode }) {
  return <span className='text-muted-foreground'>{children}</span>
}

export function Subtle({ children }: { children: ReactNode }) {
  return <span className='text-subtle'>{children}</span>
}

export function Mono({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return (
    <span className={cn('font-mono text-12-5 leading-5', muted && 'text-muted-foreground')}>
      {children}
    </span>
  )
}

export function Strong({ children }: { children: ReactNode }) {
  return <span className='font-medium'>{children}</span>
}

export function Spacer() {
  return <span className='flex-1' />
}

export function FieldRow({ children }: { children: ReactNode }) {
  return <div className='grid grid-cols-2 gap-x-4 max-sm:grid-cols-1'>{children}</div>
}
