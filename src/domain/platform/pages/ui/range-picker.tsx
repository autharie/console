import { useState } from 'react'

import { Icon } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { Segmented } from '@/components/ui/segmented'
import {
  RANGE_OPTIONS,
  customError,
  customLabel,
  historyBounds,
  iso,
  type RangeSelection,
  type RangeValue,
} from '../../range'

type RangePickerProps = {
  selection: RangeSelection
  onPreset: (range: RangeValue) => void
  onCustom: (from: string, to: string) => void
}

const CALENDAR = 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'

export function RangePicker({ selection, onPreset, onCustom }: RangePickerProps) {
  const [open, setOpen] = useState(false)
  const [now] = useState(() => Date.now())
  const bounds = historyBounds(now)
  const [from, setFrom] = useState(selection.from ?? iso(new Date(now - 7 * 864e5)))
  const [to, setTo] = useState(selection.to ?? bounds.max)
  const [error, setError] = useState('')

  const apply = () => {
    const problem = customError(from, to, Date.now())
    if (problem) {
      setError(problem)
      return
    }
    setOpen(false)
    onCustom(from, to)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <Segmented
          value={selection.range}
          onValueChange={(v) => (v === 'custom' ? setOpen(true) : onPreset(v))}
          options={[
            ...RANGE_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
            {
              value: 'custom' as const,
              label: customLabel(selection),
              icon: <Icon d={CALENDAR} />,
            },
          ]}
          aria-label='Range'
          aria-haspopup='dialog'
        />
      </PopoverAnchor>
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
            value={from}
            onChange={(e) => setFrom(e.target.value)}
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
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
          <span className='text-[12.5px] text-subtle'>
            Both days included. History goes back 90 days.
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
