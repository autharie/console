import { FilterBar, SearchInput } from '@/components/mockup'
import { Segmented } from '@/components/ui/segmented'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { FlagValue } from '../../types'

export function FlagValueSelect({
  defaultOn,
  value,
  label,
  onChange,
}: {
  defaultOn: boolean
  value: FlagValue
  label: string
  onChange: (value: FlagValue) => void
}) {
  return (
    <div className='min-w-[132px]'>
      <Select value={value} onValueChange={(v) => onChange(v as FlagValue)}>
        <SelectTrigger
          aria-label={label}
          className={cn(
            value === 'on' && 'text-ok',
            value === 'off' && 'text-er',
            value === 'def' && 'text-muted-foreground'
          )}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value='def'>Default ({defaultOn ? 'on' : 'off'})</SelectItem>
          <SelectItem value='on'>On</SelectItem>
          <SelectItem value='off'>Off</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}

export function FlagState({ on, overridden }: { on: boolean; overridden: boolean }) {
  return (
    <>
      <span className='inline-flex items-center gap-1.5 font-medium'>
        <i className={cn('size-2 rounded-full', on ? 'bg-ok' : 'bg-er')} />
        {on ? 'On' : 'Off'}
      </span>
      {overridden ? null : <span className='text-[12.5px] text-subtle'> default</span>}
    </>
  )
}

export function RolloutBar({ on, total }: { on: number; total: number }) {
  return (
    <>
      <span
        title={`${on} of ${total} organisations have it on`}
        className='mr-2 inline-block h-1.5 w-20 overflow-hidden rounded-[3px] bg-muted align-middle'
      >
        <i
          className='block h-full bg-brand'
          style={{ width: `${Math.round((on / total) * 100)}%` }}
        />
      </span>
      <span className='text-[12.5px] text-subtle'>
        {on}/{total}
      </span>
    </>
  )
}

export type FeatureView = 'feature' | 'org'

export function FeatureViewTabs({
  view,
  onView,
}: {
  view: FeatureView
  onView: (view: FeatureView) => void
}) {
  return (
    <Segmented
      className='mb-4'
      value={view}
      onValueChange={onView}
      options={[
        { value: 'feature', label: 'By feature' },
        { value: 'org', label: 'By organisation' },
      ]}
    />
  )
}

type FlagFilterBarProps = {
  q: string
  onQ: (q: string) => void
  placeholder: string
  filter?: string
  onFilter?: (filter: string) => void
  options?: ReadonlyArray<{ value: string; label: string }>
}

export function FlagFilterBar({
  q,
  onQ,
  placeholder,
  filter,
  onFilter,
  options,
}: FlagFilterBarProps) {
  return (
    <FilterBar>
      <SearchInput
        value={q}
        onChange={onQ}
        placeholder={placeholder}
        className='w-[min(300px,100%)]'
      />
      {options && filter !== undefined && onFilter ? (
        <Segmented value={filter} onValueChange={onFilter} options={options} />
      ) : null}
    </FilterBar>
  )
}
