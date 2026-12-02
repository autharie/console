import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { useGetDeployments } from '@/api/deployment.api'
import {
  useGetDeploymentActions,
  useGetLogHistory,
  useGroupLogs,
  useSearchLogs,
} from '@/api/logs.api'
import { SectionPage } from '@/components/layout/page'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { liveEvent, toLogLine } from '@/data/observability/log-events'
import { MINUTE } from '@/data/observability/seeded'
import type { Connection } from '../../hooks/use-log-stream'
import { DEFAULT_SEARCH_LEVEL, DEFAULT_SEARCH_WINDOW_MINUTES, type SearchLevel } from '../../search'
import { WINDOWS, keepRecent, type LogLine } from '../../stream'
import { PageLogs } from '../ui/page-logs'
import { PageLogsSearch, type ResultView } from '../ui/page-logs-search'

type Mode = 'live' | 'search'

const TEXT_DEBOUNCE_MS = 300
const TAIL_EVERY_MS = 3500

export default function PageLogsFeature() {
  const { deploymentId } = useParams({ strict: false }) as { deploymentId?: string }
  const deployments = useGetDeployments()
  const deployment =
    deployments.data?.find((entry) => entry.id === deploymentId) ?? deployments.data?.[0]
  const scopeId = deployment?.id ?? ''

  const [openedAt] = useState(() => Date.now())
  const history = useGetLogHistory(openedAt)
  const actions = useGetDeploymentActions(scopeId, openedAt)

  const [mode, setMode] = useState<Mode>('live')

  const [minutes, setMinutes] = useState<number>(WINDOWS[1].minutes)
  const [running, setRunning] = useState(true)
  const [arrived, setArrived] = useState<LogLine[]>([])
  const ticks = useRef(0)

  useEffect(() => {
    if (mode !== 'live' || !running) return

    const timer = setInterval(() => {
      const at = Date.now()
      const burst = ticks.current % 3 === 2 ? 2 : 1
      const batch = Array.from({ length: burst }, (_, offset) =>
        toLogLine(liveEvent(ticks.current * 2 + offset, at + offset * 120))
      )

      ticks.current += 1
      setArrived((held) => keepRecent(held, batch))
    }, TAIL_EVERY_MS)

    return () => clearInterval(timer)
  }, [mode, running])

  const lines = useMemo(() => {
    const since = Date.now() - minutes * MINUTE
    return [...(history.data ?? []), ...arrived].filter((line) => Date.parse(line.at) >= since)
  }, [history.data, arrived, minutes])

  const connection: Connection = { state: running ? 'live' : 'paused' }

  const [windowMinutes, setWindowMinutes] = useState(DEFAULT_SEARCH_WINDOW_MINUTES)
  const [floor, setFloor] = useState<SearchLevel>(DEFAULT_SEARCH_LEVEL)
  const [text, setText] = useState('')
  const [debouncedText, setDebouncedText] = useState('')
  const [view, setView] = useState<ResultView>('lines')
  const [searchedAt, setSearchedAt] = useState(openedAt)

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedText(text), TEXT_DEBOUNCE_MS)
    return () => clearTimeout(timeout)
  }, [text])

  const query = { now: searchedAt, windowMinutes, floor, text: debouncedText }
  const search = useSearchLogs(scopeId, openedAt, query)
  const group = useGroupLogs(openedAt, query, view === 'signatures')
  const result = search.data

  const modeToggle = (
    <Tabs value={mode} onValueChange={(value) => setMode(value as Mode)}>
      <TabsList>
        <TabsTrigger value='live'>Live</TabsTrigger>
        <TabsTrigger value='search'>Search</TabsTrigger>
      </TabsList>
    </Tabs>
  )

  return (
    <SectionPage
      title='Logs'
      description="Live tail of this deployment's pods, or a 30-day stored search."
      actions={modeToggle}
    >
      {mode === 'live' ? (
        <PageLogs
          deployment={deployment}
          lines={lines}
          minutes={minutes}
          onMinutesChange={setMinutes}
          connection={connection}
          onToggle={() => setRunning((wasRunning) => !wasRunning)}
          isLoading={deployments.isLoading || history.isLoading}
        />
      ) : (
        <PageLogsSearch
          scopeLabel={deployment?.name ?? ''}
          windowMinutes={windowMinutes}
          onWindowChange={setWindowMinutes}
          floor={floor}
          onFloorChange={setFloor}
          text={text}
          onTextChange={setText}
          onRun={() => setSearchedAt(Date.now())}
          view={view}
          onViewChange={setView}
          result={result}
          isLoading={deployments.isLoading || search.isLoading}
          elapsedMs={result ? 22 + result.total_hits / 60 : null}
          errorStatus={null}
          groupResult={group.data}
          isGrouping={group.isLoading}
          groupErrorStatus={null}
          actions={actions.data ?? []}
          windowFrom={searchedAt - windowMinutes * MINUTE}
          windowTo={searchedAt}
        />
      )}
    </SectionPage>
  )
}
