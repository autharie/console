import { useId, type ReactNode } from 'react'

import { Icon } from '@/components/mockup'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type LabeledInputProps = {
  label: string
  value: string
  onChange?: (value: string) => void
  error?: string
  hint?: ReactNode
  placeholder?: string
  readOnly?: boolean
  mono?: boolean
  inputMode?: 'decimal' | 'url'
  suffix?: string
  inputClassName?: string
}

export function LabeledInput({
  label,
  value,
  onChange,
  error,
  hint,
  placeholder,
  readOnly,
  mono,
  inputMode,
  suffix,
  inputClassName,
}: LabeledInputProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ')
  return (
    <div className='min-w-0'>
      <label htmlFor={id} className='mb-1.5 block text-13 font-medium'>
        {label}
      </label>
      <div className='flex items-center gap-2'>
        <Input
          id={id}
          type='text'
          autoComplete='off'
          spellCheck={false}
          inputMode={inputMode}
          readOnly={readOnly}
          placeholder={placeholder}
          value={value}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
          className={cn(
            mono && 'font-mono text-[13px]',
            readOnly && 'bg-muted text-muted-foreground',
            inputClassName
          )}
        />
        {suffix ? <span className='text-13 text-muted-foreground'>{suffix}</span> : null}
      </div>
      {error ? (
        <p id={errorId} role='alert' className='mt-1.5 flex items-start gap-1.5 text-12-5 text-er'>
          <Icon name='alert' className='mt-px size-[15px] shrink-0' />
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className='mt-1.5 text-12-5 text-muted-foreground'>
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function Card({
  title,
  label,
  className,
  children,
}: {
  title?: ReactNode
  label?: string
  className?: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <section
      aria-label={title ? undefined : label}
      aria-labelledby={title ? id : undefined}
      className={cn('rounded-xl border border-border bg-background p-5', className)}
    >
      {title ? (
        <h2 id={id} className='mb-3 text-[15px] font-medium'>
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  )
}
