import { useEffect, useRef, useState } from 'react'

import {
  locateLine,
  useDeployment,
  useExportLogs,
  useLogs,
  useTickLogs,
} from '@/api/deployment.api'
import { Icon, PageHeader } from '@/components/mockup'
import { toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { deploymentPath, go, orgPath, withSearch } from '@/lib/nav'

import { formatLineTime, downloadText } from '../../logic/format'
import { highlightWords, LOG_RANGES, lineAsJson, parseLogQuery, quoteValue } from '../../logic/logs'
import { LOGS_STEP, omitDefault, type LogsSearch } from '../../search'
import type { FieldValue, LogLevelFilter, LogLine, LogRange } from '../../types'
import { LogsFilters } from '../ui/logs-filters'
import { LogsPanel } from '../ui/logs-panel'

type Props = {
  orgId: string
  deploymentId: string
  search: LogsSearch
  onSearch: (patch: Partial<LogsSearch>, replace?: boolean) => void
}

type StreamMode = 'live' | 'manual' | 'auto'

const TICK_MS = 2600

const parseLevel = (value: FieldValue): LogsSearch['level'] =>
  value === 'info' || value === 'warn' || value === 'error' ? value : undefined

export function LogsFeature({ orgId, deploymentId, search, onSearch }: Props) {
  const deployment = useDeployment(deploymentId)
  const range: LogRange = search.range ?? '15m'
  const level: LogLevelFilter = search.level ?? 'all'
  const source = search.source ?? 'all'
  const bucket = search.bucket ?? null
  const open = search.open ?? null
  const q = search.q ?? ''
  const limit = search.limit ?? LOGS_STEP

  const [mode, setMode] = useState<StreamMode>('live')
  const [text, setText] = useState(q)
  const [syncedQ, setSyncedQ] = useState(q)
  if (syncedQ !== q) {
    setSyncedQ(q)
    setText(q)
  }

  const logs = useLogs({ q, level, source, range, bucket, limit })
  const { mutate: tickLogs } = useTickLogs()
  const exporter = useExportLogs()

  const live = range === '15m' && mode === 'live' && bucket === null
  const firstScreen = limit === LOGS_STEP
  const tickRef = useRef(live && firstScreen)
  useEffect(() => {
    tickRef.current = live && firstScreen
  }, [live, firstScreen])
  useEffect(() => {
    const id = setInterval(() => {
      const scrolled = (document.getElementById('app')?.scrollTop ?? window.scrollY) > 8
      if (tickRef.current && !scrolled && !document.hidden) tickLogs()
    }, TICK_MS)
    return () => clearInterval(id)
  }, [tickLogs])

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

  const showAround = async (line: LogLine) => {
    const hit = await locateLine(range, line.id, LOGS_STEP)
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

  const downloadLogs = () =>
    exporter.mutate(
      { q, level, source, range, bucket },
      {
        onSuccess: (rows) => {
          const name = `${deployment?.name ?? 'deployment'}-logs-${range}.json`
          downloadText(name, 'application/json', JSON.stringify(rows.map(lineAsJson), null, 1))
          toast(`${name} saved`)
        },
      }
    )

  const askSupport = (ref: string) =>
    go(
      withSearch(orgPath(orgId, 'support/new'), {
        type: 'deployment',
        dep: deploymentId,
        ref,
      })
    )

  const result = logs.data
  const paused = mode !== 'live'
  const anyFilter = Boolean(q) || level !== 'all' || source !== 'all' || bucket !== null

  return (
    <>
      <PageHeader
        title='Logs'
        description={`${deployment?.name ?? ''}, ${LOG_RANGES[range].label}${live ? ', live' : ''}.`}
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
            <Button onClick={downloadLogs}>Download</Button>
          </>
        }
      />
      <LogsFilters
        query={text}
        level={level}
        source={source}
        range={range}
        onQuery={(value) => {
          setText(value)
          resumeAuto()
          onSearch({ q: value || undefined, limit: undefined }, true)
        }}
        onLevel={(value) => filter({ level: parseLevel(value) })}
        onSource={(value) => filter({ source: omitDefault(value, 'all') })}
        onRange={(value) =>
          onSearch({ range: omitDefault(value, '15m'), bucket: undefined, limit: undefined })
        }
      />
      {result ? (
        <LogsPanel
          lines={result.lines}
          buckets={result.buckets}
          from={result.from}
          span={LOG_RANGES[range].span}
          size={LOG_RANGES[range].size}
          range={range}
          bucket={bucket}
          open={open}
          fresh={result.fresh}
          matched={result.matched}
          totalInRange={result.totalInRange}
          anyFilter={anyFilter}
          live={live}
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
            onAround: (line) => void showAround(line),
            onAskSupport: (line) => askSupport(`log line ${formatLineTime(line.t)}`),
          }}
        />
      ) : null}
    </>
  )
}
