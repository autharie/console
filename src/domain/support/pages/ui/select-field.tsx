import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const EMPTY = '__empty__'

type SelectFieldProps = {
  value: string
  onChange: (value: string) => void
  options: ReadonlyArray<readonly [value: string, label: string]>
  label: string
  className?: string
}

export function SelectField({ value, onChange, options, label, className }: SelectFieldProps) {
  const toRadix = (v: string) => v || EMPTY
  return (
    <Select value={toRadix(value)} onValueChange={(v) => onChange(v === EMPTY ? '' : v)}>
      <SelectTrigger aria-label={label} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(([v, text]) => (
          <SelectItem key={v} value={toRadix(v)}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
