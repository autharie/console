import type { ReactNode } from 'react'

import { Field } from '@/components/mockup'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import { Slider } from '@/components/ui/slider'

import { BLOCK_COLOURS } from '../../data/theme'
import type { PropValue } from '../../types'
import { Swatches } from './swatches'

type RangeFieldProps = {
  label: string
  value: number
  min: number
  max: number
  unit: string
  onChange: (value: number) => void
}

export function RangeField({ label, value, min, max, unit, onChange }: RangeFieldProps) {
  return (
    <Field
      label={
        <span className='flex justify-between gap-2'>
          {label}
          <output className='font-normal text-subtle tabular-nums'>
            {value}
            {unit}
          </output>
        </span>
      }
    >
      <Slider
        aria-label={label}
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className='m-0.5 accent-brand-fixed'
      />
    </Field>
  )
}

type SegFieldProps = {
  label: string
  value: string | number
  options: ReadonlyArray<readonly [value: string | number, label: string]>
  onPick: (value: PropValue) => void
}

export function SegField({ label, value, options, onPick }: SegFieldProps) {
  const byKey = new Map(options.map(([v]) => [String(v), v]))
  return (
    <Field label={label}>
      <Segmented
        className='flex w-full'
        value={String(value)}
        onValueChange={(key) => onPick(byKey.get(key) ?? key)}
        options={options.map(([v, text]) => ({ value: String(v), label: text }))}
      />
    </Field>
  )
}

type ColourFieldProps = {
  label: string
  value: string
  allowNone?: boolean
  onPick: (colour: string) => void
}

export function ColourField({ label, value, allowNone, onPick }: ColourFieldProps) {
  return (
    <Field label={label}>
      <Swatches
        label={label}
        colours={BLOCK_COLOURS}
        value={value}
        onPick={onPick}
        allowNone={allowNone}
        custom
      />
    </Field>
  )
}

type TextFieldProps = {
  label: string
  value: string
  placeholder?: string
  hint?: ReactNode
  onChange: (value: string) => void
}

export function TextField({ label, value, placeholder, hint, onChange }: TextFieldProps) {
  return (
    <Field label={label} hint={hint}>
      <Input
        aria-label={label}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  )
}
