import { Segmented } from '@/components/ui/segmented'

import type { LogLevelFilter, LogRange } from '../../types'
import { SearchInput } from './search-input'
import { SimpleSelect } from './simple-select'

const LEVELS: Array<{ value: LogLevelFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'info', label: 'Info' },
  { value: 'warn', label: 'Warn' },
  { value: 'error', label: 'Error' },
]

const RANGES: Array<{ value: LogRange; label: string }> = [
  { value: '15m', label: '15 min' },
  { value: '1h', label: '1 h' },
  { value: '24h', label: '24 h' },
]

const sourceOptions = (sources: string[]) => [
  { value: 'all', label: 'All sources' },
  ...sources.map((s) => ({ value: s, label: s })),
]

const EXAMPLES = ['level=error', 'realm=staff', '"login failed"', 'client=practitioner-mobile']

type LogsFiltersProps = {
  query: string
  level: LogLevelFilter
  source: string
  sources: string[]
  range: LogRange
  onQuery: (value: string) => void
  onLevel: (value: LogLevelFilter) => void
  onSource: (value: string) => void
  onRange: (value: LogRange) => void
}

export function LogsFilters(p: LogsFiltersProps) {
  return (
    <>
      <div className='mb-3 flex flex-wrap items-center gap-2'>
        <SearchInput
          value={p.query}
          onChange={p.onQuery}
          placeholder='Search, e.g. realm=customers "login failed"'
          label='Search logs'
        />
        <SimpleSelect
          label='Source'
          value={p.source}
          onChange={p.onSource}
          options={sourceOptions(p.sources)}
          className='w-[170px]'
        />
        <Segmented value={p.level} onValueChange={p.onLevel} options={LEVELS} />
        <Segmented value={p.range} onValueChange={p.onRange} options={RANGES} />
      </div>
      <div className='-mt-1 mb-3 flex flex-wrap items-center gap-1.5 text-[12.5px] text-subtle'>
        <span>Try</span>
        {EXAMPLES.map((x) => (
          <button
            key={x}
            type='button'
            onClick={() => p.onQuery(x)}
            className='cursor-pointer rounded-sm border-0 bg-muted px-1.5 py-px font-mono text-xs text-muted-foreground hover:bg-brand-soft hover:text-brand'
          >
            {x}
          </button>
        ))}
        <span>· click a bar to zoom, a line to see its fields</span>
      </div>
    </>
  )
}
