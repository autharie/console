import { useId, useState, type KeyboardEvent, type ReactNode } from 'react'

import { Icon, Tag } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

import {
  addEntry,
  isLocalEntry,
  removeEntry,
  type EntryValidator,
} from '../../adapters/application-flow'
import { MAX_ENTRIES } from '../../adapters/application-form'

type EntryToggle = {
  isOn: (entry: string) => boolean
  onToggle: (entry: string, on: boolean) => void
}

type ListInputProps = {
  title: string
  addLabel: string
  placeholder: string
  description?: ReactNode
  optional?: boolean
  entries: readonly string[]
  onChange: (entries: string[]) => void
  validate: EntryValidator
  max?: number
  toggle?: EntryToggle
}

export function ListInput({
  title,
  addLabel,
  placeholder,
  description,
  optional,
  entries,
  onChange,
  validate,
  max = MAX_ENTRIES,
  toggle,
}: ListInputProps) {
  const id = useId()
  const errorId = `${id}-error`
  const descriptionId = `${id}-description`
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)

  const add = () => {
    const result = addEntry(entries, draft, validate, max)
    setError(result.error)
    if (result.added) {
      onChange(result.entries)
      setDraft('')
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    add()
  }

  const describedBy = [description ? descriptionId : null, error ? errorId : null]
    .filter(Boolean)
    .join(' ')

  return (
    <div>
      <div className='mb-1 flex items-baseline gap-2.5'>
        <h2 className='text-[15px] font-medium'>{title}</h2>
        {optional ? <Tag>Optional</Tag> : null}
        <span className='ml-auto text-12-5 text-subtle' aria-live='polite'>
          {entries.length} of {max}
        </span>
      </div>
      {description ? (
        <p id={descriptionId} className='mb-3 max-w-[560px] text-13 text-muted-foreground'>
          {description}
        </p>
      ) : null}
      <div className='flex max-w-[640px] gap-2'>
        <Input
          type='text'
          inputMode='url'
          autoComplete='off'
          spellCheck={false}
          aria-label={addLabel}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          placeholder={placeholder}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value)
            if (error) setError(null)
          }}
          onKeyDown={onKeyDown}
          className='h-10 font-mono text-[13.5px]'
        />
        <Button type='button' className='h-10 px-4' onClick={add}>
          Add
        </Button>
      </div>
      {error ? (
        <p
          id={errorId}
          role='alert'
          className='mt-2 flex max-w-[640px] items-start gap-1.5 text-12-5 text-er'
        >
          <Icon name='alert' className='mt-px size-[15px] shrink-0' />
          {error}
        </p>
      ) : null}
      {entries.length ? (
        <ul className='m-0 mt-3.5 flex max-w-[640px] list-none flex-col gap-2 p-0'>
          {entries.map((entry) => (
            <li
              key={entry}
              className='flex min-h-11 items-center gap-2.5 rounded-lg border border-border bg-surface py-1 pr-1.5 pl-3.5'
            >
              <span
                className={cn(
                  'min-w-0 flex-1 truncate font-mono text-[13px]',
                  toggle && !toggle.isOn(entry) && 'text-subtle line-through'
                )}
                title={entry}
              >
                {entry}
              </span>
              {isLocalEntry(entry) ? <Tag tone='wa'>Local</Tag> : null}
              {toggle ? (
                <Switch
                  aria-label={`Enable ${entry}`}
                  checked={toggle.isOn(entry)}
                  onCheckedChange={(on) => toggle.onToggle(entry, on)}
                />
              ) : null}
              <Button
                type='button'
                variant='ghost'
                size='icon'
                aria-label={`Remove ${entry}`}
                onClick={() => onChange(removeEntry(entries, entry))}
              >
                <Icon name='x' />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
