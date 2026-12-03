import { useEffect, useMemo, useRef, useState } from 'react'

import { useDeployment, useLogs, useLogStream } from '@/api/deployment.api'
import { Callout, EmptyState, Icon, PageHeader } from '@/components/mockup'
import { toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { deploymentPath, go, orgPath, withSearch } from '@/lib/nav'

import {
  filterLines,
  histogramOf,
  locateLine,
  matchesWords,
  mergeLive,
  SEARCH_LIMIT,
  sourcesOf,
  splitQuery,
  toLogLines,
  toStreamLine,
} from '../../adapters/logs'
import { downloadText, formatLineTime } from '../../logic/format'
import { highlightWords, LOG_RANGES, lineAsJson, parseLogQuery, quoteValue } from '../../logic/logs'
import { LOGS_STEP, omitDefault, type LogsSearch } from '../../search'
import type { FieldValue, LogLevelFilter, LogLine, LogRange } from '../../types'
import { LogsFilters } from '../ui/logs-filters'
import { LogsPanel } from '../ui/logs-panel'
import { ErrorState, Loading } from './query-state'

type Props = {
  orgId: string
  deploymentId: string
  search: LogsSearch
  onSearch: (patch: Partial<LogsSearch>, replace?: boolean) => void
}

type StreamMode = 'live' | 'manual' | 'auto'

const QUERY_DEBOUNCE_MS = 400
const NEVER_FRESH = Number.MAX_SAFE_INTEGER

const parseLevel = (value: FieldValue): LogsSearch['level'] =>
  value === 'info' || value === 'warn' || value === 'error' ? value : undefined

export function LogsFeature({ orgId, deploymentId, search, onSearch }: Props) {
  const deployment = useDeployment(deploymentId)
  const range: LogRange = search.range ?? '15m'
  const bucket = search.bucket ?? null
  const open = search.open ?? null
  const q = search.q ?? ''
  const limit = search.limit ?? LOGS_STEP
  const split = useMemo(() => splitQuery(q), [q])
  const level: LogLevelFilter = split.level ?? search.level ?? 'all'
  const source = split.source ?? search.source ?? 'all'

  const [mode, setMode] = useState<StreamMode>('live')
  const [text, setText] = useState(q)
  const [syncedQ, setSyncedQ] = useState(q)
  if (syncedQ !== q) {
    setSyncedQ(q)
    setText(q)
  }
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const logs = useLogs(deploymentId, { q: split.q, range, level })
  const live = range === '15m' && mode === 'live' && bucket === null
  const stream = useLogStream(deploymentId, 15, range === '15m' && mode !== 'manual')

  const histogram = useMemo(
    () => (logs.data?.result ? histogramOf(logs.data.result, logs.data.errorSeries) : null),
    [logs.data]
  )
  const searched = useMemo(() => toLogLines(logs.data?.hits ?? []), [logs.data])
  const streamed = useMemo(
    () =>
      stream.lines
        .map(toStreamLine)
        .filter(
          (l) =>
            matchesWords(l, split.q) &&
            (level === 'all' || l.level === level) &&
            (source === 'all' || l.source === source)
        ),
    [stream.lines, split.q, level, source]
  )
  const all = useMemo(
    () => (range === '15m' && mode !== 'manual' ? mergeLive(searched, streamed) : searched),
    [range, mode, searched, streamed]
  )
  const matched = useMemo(
    () => filterLines(all, { level, source, bucket: histogram, index: bucket }),
    [all, level, source, histogram, bucket]
  )

  const resumeAuto = () => {
    if (mode === 'auto') setMode('live')
  }

  const filter = (patch: Partial<LogsSearch>) => onSearch({ ...patch, limit: undefined })

  const addFilter = (key: string, value: FieldValue) => {
    resumeAuto()
    if (key === 'level') return filter({ level: parseLevel(value), open: undefined })
    if (key === 'source') return filter({ source: String(value), open: undefined })
    const have = parseLogQuery(q).some(
      (t) => 'key' in t && t.key === key.toLowerCase() && t.value === String(value).toLowerCase()
    )
    filter({ q: have ? search.q : `${q} ${key}=${quoteValue(value)}`.trim(), open: undefined })
  }

  const clearFilters = () =>
    onSearch({
      q: undefined,
      level: undefined,
      source: undefined,
      bucket: undefined,
      limit: undefined,
    })

  const toggleLine = (id: number) => {
    if (open === id) {
      resumeAuto()
      onSearch({ open: undefined })
      return
    }
    if (mode === 'live' && range === '15m') setMode('auto')
    onSearch({ open: id })
  }

  const showAround = (line: LogLine) => {
    if (!histogram) return
    const hit = locateLine(all, histogram, line, LOGS_STEP)
    if (!hit) return
    onSearch({
      q: undefined,
      level: undefined,
      source: undefined,
      bucket: hit.bucket,
      limit: omitDefault(hit.limit, LOGS_STEP),
      open: line.id,
    })
  }

  const truncated = (logs.data?.result?.total_hits ?? 0) > SEARCH_LIMIT

  const downloadLogs = () => {
    const name = `${deployment?.name ?? 'deployment'}-logs-${range}.json`
    downloadText(name, 'application/json', JSON.stringify(matched.map(lineAsJson), null, 1))
    toast(truncated ? `${name} saved, newest ${SEARCH_LIMIT} lines` : `${name} saved`)
  }

  const askSupport = (ref: string) =>
    go(
      withSearch(orgPath(orgId, 'support/new'), {
        type: 'deployment',
        dep: deploymentId,
        ref,
      })
    )

  const paused = mode !== 'live'
  const anyFilter = Boolean(q) || level !== 'all' || source !== 'all' || bucket !== null
  const liveNow = live && stream.connection.state === 'live'
  const panelBuckets = histogram?.buckets ?? []

  return (
    <>
      <PageHeader
        title='Logs'
        description={`${deployment?.name ?? ''}, ${LOG_RANGES[range].label}${liveNow ? ', live' : ''}.`}
        actions={
          <>
            <Button variant='ghost' onClick={() => askSupport('logs page')}>
              <Icon name='info' />
              Ask support
            </Button>
            <Button
              onClick={() => {
                const next = paused ? 'live' : 'manual'
                setMode(next)
                toast(next === 'manual' ? 'Stream paused' : 'Stream resumed')
              }}
            >
              {paused ? 'Resume stream' : 'Pause stream'}
            </Button>
            <Button onClick={downloadLogs} disabled={!matched.length}>
              Download
            </Button>
          </>
        }
      />
      <LogsFilters
        query={text}
        level={level}
        source={source}
        sources={Array.from(
          new Set([...sourcesOf(logs.data?.result?.facets), ...(source === 'all' ? [] : [source])])
        )}
        range={range}
        onQuery={(value) => {
          setText(value)
          resumeAuto()
          window.clearTimeout(timer.current)
          timer.current = window.setTimeout(
            () => onSearch({ q: value || undefined, limit: undefined }, true),
            QUERY_DEBOUNCE_MS
          )
        }}
        onLevel={(value) => filter({ level: parseLevel(value) })}
        onSource={(value) => filter({ source: omitDefault(value, 'all') })}
        onRange={(value) =>
          onSearch({ range: omitDefault(value, '15m'), bucket: undefined, limit: undefined })
        }
      />
      {stream.connection.state === 'stopped' ? (
        <Callout tone='wa' icon='tri' className='mb-3'>
          {stream.connection.why}
        </Callout>
      ) : null}
      {logs.error ? (
        <ErrorState error={logs.error} onRetry={() => void logs.refetch()} />
      ) : logs.isLoading ? (
        <Loading />
      ) : logs.data?.unavailable ? (
        <EmptyState>Log search is not set up on this installation.</EmptyState>
      ) : (
        <>
          <LogsPanel
            lines={matched.slice(0, limit)}
            buckets={panelBuckets}
            from={histogram?.from ?? 0}
            span={histogram?.span ?? LOG_RANGES[range].span}
            size={histogram?.size ?? LOG_RANGES[range].size}
            range={range}
            bucket={bucket}
            open={open}
            fresh={NEVER_FRESH}
            matched={matched.length}
            totalInRange={Math.max(logs.data?.result?.total_hits ?? 0, all.length)}
            anyFilter={anyFilter}
            live={liveNow}
            paused={paused}
            autoPaused={mode === 'auto'}
            words={highlightWords(parseLogQuery(q))}
            onBucket={(i) => {
              resumeAuto()
              onSearch({ bucket: bucket === i ? undefined : i, limit: undefined, open: undefined })
            }}
            onClearFilters={clearFilters}
            onToggleLine={toggleLine}
            limit={limit}
            onMore={() => onSearch({ limit: limit + LOGS_STEP })}
            detail={{
              onAddFilter: addFilter,
              onViewTrace: (traceId) =>
                go(
                  withSearch(deploymentPath(orgId, deploymentId, 'observability/traces'), {
                    trace: traceId,
                  })
                ),
              onCopyJson: (line) => {
                void navigator.clipboard?.writeText(JSON.stringify(lineAsJson(line)))
                toast('Copied')
              },
              onAround: showAround,
              onAskSupport: (line) => askSupport(`log line ${formatLineTime(line.t)}`),
            }}
          />
          {truncated ? (
            <p className='mt-3 text-[12.5px] text-subtle'>
              Showing the newest {SEARCH_LIMIT} lines of this period. Narrow the range or the
              filters to see older ones.
            </p>
          ) : null}
        </>
      )}
    </>
  )
}
