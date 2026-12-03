import { Fragment } from 'react'

import { Box, EmptyState, Icon, StatusDot, Tag } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { fmt } from '@/lib/seeded'
import { cn } from '@/lib/utils'

import { formatClock, formatLineTime } from '../../logic/format'
import { LOGS_STEP } from '../../search'
import type { FieldValue, LogLevel, LogLine, LogRange } from '../../types'
import { edgeOf } from './edge'
import { HoverTip } from './hover-tip'

export type LogBucket = { count: number; errors: number }

const LEVEL: Record<LogLevel, string> = {
  info: 'bg-muted text-muted-foreground',
  warn: 'bg-wa-soft text-wa',
  error: 'bg-er-soft text-er',
}

function Highlighted({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return <>{text}</>
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const parts = text.split(new RegExp(`(${escaped.join('|')})`, 'ig'))
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <mark key={i} className='rounded-[2px] bg-wa/30 px-px text-inherit'>
            {p}
          </mark>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        )
      )}
    </>
  )
}

type HistogramProps = {
  buckets: LogBucket[]
  from: number
  span: number
  size: number
  range: LogRange
  selected: number | null
  onSelect: (index: number) => void
}

function Histogram({ buckets, from, span, size, range, selected, onSelect }: HistogramProps) {
  const max = Math.max(1, ...buckets.map((b) => b.count))
  const seconds = range === '15m'
  const n = buckets.length
  return (
    <>
      <div
        role='group'
        aria-label='Log volume; click a bar to show only that period'
        className='flex h-[92px] items-end gap-0.5 px-4 pt-7'
      >
        {buckets.map((b, i) => {
          const tip = `${formatClock(from + i * size, seconds)} – ${formatClock(from + (i + 1) * size, seconds)} · ${b.count} line${b.count === 1 ? '' : 's'}${b.errors ? ` · ${b.errors} error${b.errors > 1 ? 's' : ''}` : ''}`
          const on = i === selected
          return (
            <button
              key={i}
              type='button'
              aria-label={tip}
              aria-pressed={on}
              onClick={() => onSelect(i)}
              style={{ height: `${Math.max(3, (b.count / max) * 100).toFixed(0)}%` }}
              className={cn(
                'group relative min-h-0.5 flex-1 cursor-pointer rounded-t-xs border-0 bg-brand-container p-0 transition-[background-color,opacity] duration-100 hover:bg-brand',
                !b.count && 'bg-secondary',
                on && 'bg-brand',
                selected !== null && !on && 'opacity-35'
              )}
            >
              <b
                className='absolute inset-x-0 bottom-0 rounded-t-xs bg-er'
                style={{ height: `${b.count ? ((b.errors / b.count) * 100).toFixed(0) : 0}%` }}
              />
              <HoverTip text={tip} edge={edgeOf(i, n, 6)} />
            </button>
          )
        })}
      </div>
      <div className='flex justify-between px-4 pt-1.5 pb-3 font-mono text-[11px]/[15px] text-subtle'>
        <span>{formatClock(from)}</span>
        <span>{formatClock(from + span / 2)}</span>
        <span>now</span>
      </div>
    </>
  )
}

type DetailProps = {
  line: LogLine
  onAddFilter: (key: string, value: FieldValue) => void
  onViewTrace: (traceId: string) => void
  onCopyJson: (line: LogLine) => void
  onAround: (line: LogLine) => void
  onAskSupport: (line: LogLine) => void
}

function LineDetail({
  line,
  onAddFilter,
  onViewTrace,
  onCopyJson,
  onAround,
  onAskSupport,
}: DetailProps) {
  const entries: Array<[string, FieldValue]> = [
    ['level', line.level],
    ['source', line.source],
    ...Object.entries(line.fields),
  ]
  const trace = line.fields.trace
  return (
    <TableRow className='border-0 hover:bg-transparent'>
      <TableCell
        colSpan={4}
        className='h-auto border-b border-border bg-surface px-4 py-3 pb-3.5 font-sans whitespace-normal'
      >
        <div className='mb-3 flex flex-wrap gap-1.5'>
          {entries.map(([k, v]) => (
            <button
              key={k}
              type='button'
              title={`Show only lines where ${k} is ${v}`}
              onClick={() => onAddFilter(k, v)}
              className='group inline-flex h-[26px] max-w-full cursor-pointer items-center gap-1.5 rounded-[5px] border border-border bg-background px-2 font-mono text-xs text-foreground hover:border-brand hover:text-brand'
            >
              <span className='text-subtle'>{k}</span>
              {String(v)}
              <Icon name='plus' className='size-3 text-subtle group-hover:text-brand' />
            </button>
          ))}
        </div>
        <div className='flex flex-wrap gap-2'>
          {trace ? (
            <Button size='sm' onClick={() => onViewTrace(String(trace))}>
              <Icon name='ext' />
              View trace
            </Button>
          ) : null}
          <Button size='sm' onClick={() => onCopyJson(line)}>
            <Icon name='copy' />
            Copy as JSON
          </Button>
          <Button size='sm' variant='ghost' onClick={() => onAround(line)}>
            Show lines around
          </Button>
          {line.level === 'error' ? (
            <Button size='sm' variant='ghost' onClick={() => onAskSupport(line)}>
              Ask support
            </Button>
          ) : null}
        </div>
      </TableCell>
    </TableRow>
  )
}

type LogsPanelProps = {
  lines: LogLine[]
  buckets: LogBucket[]
  from: number
  span: number
  size: number
  range: LogRange
  bucket: number | null
  open: number | null
  fresh: number
  matched: number
  totalInRange: number
  anyFilter: boolean
  live: boolean
  paused: boolean
  autoPaused: boolean
  words: string[]
  limit: number
  onBucket: (index: number) => void
  onClearFilters: () => void
  onToggleLine: (id: number) => void
  onMore: () => void
  detail: Omit<DetailProps, 'line'>
}

function StreamState({
  p,
}: {
  p: Pick<LogsPanelProps, 'live' | 'paused' | 'autoPaused' | 'bucket'>
}) {
  if (p.live) {
    return (
      <>
        <StatusDot tone='in'>Live</StatusDot>
        <span className='text-subtle'>New lines appear on top</span>
      </>
    )
  }
  if (p.paused) {
    return (
      <>
        <StatusDot tone='wa'>Paused</StatusDot>
        <span className='text-subtle'>
          {p.autoPaused ? 'While you read a line' : 'New lines are held'}
        </span>
      </>
    )
  }
  return (
    <>
      <StatusDot tone='neutral'>Not live</StatusDot>
      <span className='text-subtle'>
        {p.bucket !== null ? 'A period is selected' : 'Live works on the last 15 minutes'}
      </span>
    </>
  )
}

export function LogsPanel(p: LogsPanelProps) {
  const seconds = p.range === '15m'
  const counted = p.matched !== p.totalInRange || p.anyFilter ? ` of ${fmt(p.totalInRange)}` : ''
  return (
    <Box>
      <div className='flex min-h-12 flex-wrap items-center gap-2.5 border-b border-border px-4 py-2.5 text-[13px]'>
        <StreamState p={p} />
        <span className='flex-1' />
        {p.bucket !== null ? (
          <Tag tone='br' onRemove={() => p.onBucket(p.bucket as number)} removeLabel='Clear period'>
            {formatClock(p.from + p.bucket * p.size, seconds)} –{' '}
            {formatClock(p.from + (p.bucket + 1) * p.size, seconds)}
          </Tag>
        ) : null}
        <span className='text-muted-foreground'>
          {fmt(p.matched)}
          {counted} lines
        </span>
        {p.anyFilter ? (
          <Button size='sm' variant='ghost' onClick={p.onClearFilters}>
            Clear filters
          </Button>
        ) : null}
      </div>
      <Histogram
        buckets={p.buckets}
        from={p.from}
        span={p.span}
        size={p.size}
        range={p.range}
        selected={p.bucket}
        onSelect={p.onBucket}
      />
      {p.lines.length ? (
        <>
          <Table>
            <TableHeader className='[&_tr]:border-0'>
              <TableRow className='border-0 hover:bg-transparent'>
                <TableHead>Time</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Message</TableHead>
                <TableHead className='max-sm:hidden'>Source</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {p.lines.map((l) => {
                const open = p.open === l.id
                return (
                  <Fragment key={l.id}>
                    <TableRow
                      tabIndex={0}
                      clickable
                      aria-expanded={open}
                      onClick={() => p.onToggleLine(l.id)}
                      onKeyDown={(e) => {
                        if (e.key !== 'Enter' && e.key !== ' ') return
                        e.preventDefault()
                        p.onToggleLine(l.id)
                      }}
                      className={cn(
                        'border-0 outline-none last:[&>td]:border-b-0 focus-visible:[&>td]:bg-surface',
                        open && '[&>td]:bg-brand-soft hover:[&>td]:bg-brand-soft',
                        l.id > p.fresh && 'nw'
                      )}
                    >
                      <TableCell className='h-[34px] border-b border-border font-mono text-[12.5px] whitespace-nowrap text-subtle'>
                        {formatLineTime(l.t)}
                      </TableCell>
                      <TableCell className='h-[34px] border-b border-border whitespace-nowrap'>
                        <span
                          className={cn(
                            'rounded-[3px] px-[5px] py-px font-mono text-[11px]',
                            LEVEL[l.level]
                          )}
                        >
                          {l.level}
                        </span>
                      </TableCell>
                      <TableCell className='h-[34px] min-w-[280px] border-b border-border font-mono text-[12.5px] whitespace-normal'>
                        <Highlighted text={l.message} words={p.words} />{' '}
                        <span className='text-subtle'>
                          {Object.entries(l.fields).map(([k, v], i) => (
                            <Fragment key={k}>
                              {i ? ' ' : ''}
                              {k}=<Highlighted text={String(v)} words={p.words} />
                            </Fragment>
                          ))}
                        </span>
                      </TableCell>
                      <TableCell className='h-[34px] border-b border-border font-mono text-[12.5px] whitespace-nowrap text-subtle max-sm:hidden'>
                        {l.source}
                      </TableCell>
                    </TableRow>
                    {open ? <LineDetail line={l} {...p.detail} /> : null}
                  </Fragment>
                )
              })}
            </TableBody>
          </Table>
          {p.matched > p.limit ? (
            <div className='border-t border-border p-4 text-center'>
              <Button size='sm' className='h-9' onClick={p.onMore}>
                Show {Math.min(LOGS_STEP, p.matched - p.limit)} more
              </Button>
              <span className='ml-2.5 text-[12.5px] text-subtle'>
                {fmt(p.matched - p.limit)} older lines
              </span>
            </div>
          ) : null}
        </>
      ) : (
        <EmptyState>
          No line matches.
          {p.anyFilter ? (
            <>
              {' '}
              <Button size='sm' onClick={p.onClearFilters}>
                Clear filters
              </Button>
            </>
          ) : null}
        </EmptyState>
      )}
    </Box>
  )
}
