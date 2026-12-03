import { useState } from 'react'

import { Icon } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { NOW } from '@/lib/seeded'
import { cn } from '@/lib/utils'

import { dayBounds, isoDay, validateDayRange } from '../../lib/series'
import { CALENDAR_PATH } from './paths'

const SEGMENT =
  'focus-ring inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-sm border-0 bg-transparent px-2.5 text-13 font-medium whitespace-nowrap text-muted-foreground transition-colors duration-100 data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-seg'

type CustomRange = {
  active: boolean
  label: string
  from?: string
  to?: string
  historyDays: number
  onApply: (from: string, to: string) => void
}

type RangeSegmentsProps<T extends string> = {
  value: string
  options: ReadonlyArray<{ value: T; label: string }>
  onChange: (value: T) => void
  custom: CustomRange
  ariaLabel: string
}

export function RangeSegments<T extends string>({
  value,
  options,
  onChange,
  custom,
  ariaLabel,
}: RangeSegmentsProps<T>) {
  return (
    <div
      role='group'
      aria-label={ariaLabel}
      className='inline-flex flex-wrap gap-0.5 rounded-md bg-muted p-0.5'
    >
      {options.map((option) => (
        <button
          key={option.value}
          type='button'
          aria-pressed={option.value === value}
          data-state={option.value === value ? 'on' : 'off'}
          onClick={() => onChange(option.value)}
          className={SEGMENT}
        >
          {option.label}
        </button>
      ))}
      <CustomRangeButton {...custom} />
    </div>
  )
}

function CustomRangeButton({ active, label, from, to, historyDays, onApply }: CustomRange) {
  const [open, setOpen] = useState(false)
  const bounds = dayBounds(historyDays)
  const [draftFrom, setDraftFrom] = useState(from ?? isoDay(new Date(NOW.getTime() - 7 * 864e5)))
  const [draftTo, setDraftTo] = useState(to ?? bounds.max)
  const [error, setError] = useState('')

  const apply = () => {
    const message = validateDayRange(draftFrom, draftTo, historyDays)
    setError(message)
    if (message) return
    setOpen(false)
    onApply(draftFrom, draftTo)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type='button'
          aria-haspopup='dialog'
          aria-pressed={active}
          data-state={active ? 'on' : 'off'}
          className={cn(SEGMENT)}
        >
          <Icon d={CALENDAR_PATH} className='size-4' />
          {label}
        </button>
      </PopoverTrigger>
      <PopoverContent align='end' aria-label='Custom range' className='w-[300px] p-3.5'>
        <div className='mb-4 grid gap-1.5'>
          <label htmlFor='range-from' className='text-[13px] font-medium'>
            From
          </label>
          <Input
            id='range-from'
            type='date'
            min={bounds.min}
            max={bounds.max}
            value={draftFrom}
            onChange={(e) => setDraftFrom(e.target.value)}
          />
        </div>
        <div className='mb-4 grid gap-1.5'>
          <label htmlFor='range-to' className='text-[13px] font-medium'>
            To
          </label>
          <Input
            id='range-to'
            type='date'
            min={bounds.min}
            max={bounds.max}
            value={draftTo}
            onChange={(e) => setDraftTo(e.target.value)}
          />
          <span className='text-[12.5px] text-subtle'>
            Both days included. History goes back {historyDays} days.
          </span>
        </div>
        <span aria-live='polite' className='block min-h-[18px] text-[12.5px] text-er'>
          {error}
        </span>
        <div className='mt-2 flex justify-end gap-2'>
          <Button size='sm' variant='ghost' onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button size='sm' variant='pri' onClick={apply}>
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
