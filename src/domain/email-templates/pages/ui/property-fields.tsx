import type { ReactNode } from 'react'

import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'

import { SWATCHES } from '../../data/builder-constants'

const LABEL = 'text-13 font-medium'

export function PanelField({
  label,
  hint,
  children,
}: {
  label: ReactNode
  hint?: ReactNode
  children: ReactNode
}) {
  return (
    <div className='mb-4 grid gap-1.5'>
      {label ? <span className={LABEL}>{label}</span> : null}
      {children}
      {hint ? <span className='text-[12.5px] text-subtle'>{hint}</span> : null}
    </div>
  )
}

type NumberFieldProps = {
  label: string
  value: number
  min: number
  max: number
  unit: string
  step?: number
  onChange: (value: number) => void
}

export function NumberField({
  label,
  value,
  min,
  max,
  unit,
  step = 1,
  onChange,
}: NumberFieldProps) {
  return (
    <div className='mb-4 grid gap-1.5'>
      <span className={cn(LABEL, 'flex justify-between gap-2')}>
        {label}
        <output className='font-normal text-subtle tabular-nums'>
          {value}
          {unit}
        </output>
      </span>
      <Slider
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        className='m-0.5 accent-brand-fixed'
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  )
}

type ColourFieldProps = {
  label: string
  value: string
  allowNone?: boolean
  onChange: (value: string) => void
}

const NO_COLOUR =
  'bg-[repeating-conic-gradient(var(--track)_0_25%,var(--background)_0_50%)_0_0/10px_10px]'

export function ColourField({ label, value, allowNone, onChange }: ColourFieldProps) {
  const options = allowNone ? ['', ...SWATCHES] : SWATCHES
  return (
    <PanelField label={label}>
      <div className='flex flex-wrap gap-2'>
        {options.map((colour) => (
          <button
            key={colour || 'none'}
            type='button'
            aria-label={colour || 'No colour'}
            aria-pressed={value === colour}
            onClick={() => onChange(colour)}
            className={cn(
              'size-7 cursor-pointer rounded-md border-2 border-border p-0',
              !colour && NO_COLOUR,
              value === colour && 'border-foreground shadow-[inset_0_0_0_2px_var(--background)]'
            )}
            style={colour ? { background: colour } : undefined}
          />
        ))}
        <input
          type='color'
          aria-label='Custom colour'
          value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#ffffff'}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className='size-7 cursor-pointer rounded-md border-2 border-border bg-transparent p-0'
        />
      </div>
    </PanelField>
  )
}

type SegmentFieldProps<T extends string | number> = {
  label: string
  value: T
  options: ReadonlyArray<readonly [T, string]>
  onChange: (value: T) => void
}

export function SegmentField<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: SegmentFieldProps<T>) {
  return (
    <PanelField label={label}>
      <Segmented
        className='flex w-full'
        value={String(value)}
        onValueChange={(next) => {
          const match = options.find(([optionValue]) => String(optionValue) === next)
          if (match) onChange(match[0])
        }}
        options={options.map(([optionValue, text]) => ({
          value: String(optionValue),
          label: text,
        }))}
      />
    </PanelField>
  )
}

type TextFieldProps = {
  label: string
  value: string
  placeholder?: string
  onChange: (value: string) => void
}

export function TextField({ label, value, placeholder, onChange }: TextFieldProps) {
  return (
    <PanelField label={label}>
      <Input
        aria-label={label}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </PanelField>
  )
}

export function VariableChips({
  names,
  onPick,
  wide,
  samples,
}: {
  names: string[]
  onPick: (name: string) => void
  wide?: boolean
  samples?: Record<string, string>
}) {
  if (!names.length) return null
  return (
    <div className='flex flex-wrap gap-1.5'>
      {names.map((name) => (
        <button
          key={name}
          type='button'
          data-keep-selection
          onClick={() => onPick(name)}
          className={cn(
            'inline-flex h-7 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-2 text-[12.5px] text-muted-foreground hover:border-brand hover:text-brand',
            wide && 'h-8 w-full justify-between overflow-hidden'
          )}
        >
          <span className='font-mono'>{`{{${name}}}`}</span>
          {samples ? <span className='min-w-0 truncate text-subtle'>{samples[name]}</span> : null}
        </button>
      ))}
    </div>
  )
}
