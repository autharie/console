import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { SectionPage } from '@/components/layout/page'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { deploymentActions } from '@/data/observability/actions'
import { deploymentFor } from '@/data/observability/deployment'
import { buildLogEvents, liveEvent, toLogLine } from '@/data/observability/log-events'
import { groupLogs, searchLogs } from '@/data/observability/log-search'
import { MINUTE } from '@/data/observability/seeded'
import type { Connection } from '@/domain/logs/hooks/use-log-stream'
import { PageLogs } from '@/domain/logs/pages/ui/page-logs'
import { PageLogsSearch, type ResultView } from '@/domain/logs/pages/ui/page-logs-search'
import {
  DEFAULT_SEARCH_LEVEL,
  DEFAULT_SEARCH_WINDOW_MINUTES,
  type SearchLevel,
} from '@/domain/logs/search'
import { WINDOWS, keepRecent, type LogLine } from '@/domain/logs/stream'

type Mode = 'live' | 'search'

const TEXT_DEBOUNCE_MS = 300
const TAIL_EVERY_MS = 3500

export function LogsPage() {
  const { deploymentId } = useParams({ strict: false }) as { deploymentId?: string }
  const deployment = deploymentFor(deploymentId)

  // Fixed when the page opens: every fixture time is measured back from here.
  const [openedAt] = useState(() => Date.now())
  const events = useMemo(() => buildLogEvents(openedAt), [openedAt])
  const actions = useMemo(
    () => deploymentActions(openedAt, deployment.id),
    [openedAt, deployment.id]
  )

  const [mode, setMode] = useState<Mode>('live')

  const [minutes, setMinutes] = useState<number>(WINDOWS[1].minutes)
  const [running, setRunning] = useState(true)
  const [arrived, setArrived] = useState<LogLine[]>([])
  const ticks = useRef(0)

  const history = useMemo(
    () => events.filter((event) => event.at >= openedAt - 60 * MINUTE).map(toLogLine),
    [events, openedAt]
  )

  // The tail keeps arriving while it is shown and not paused.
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
    return [...history, ...arrived].filter((line) => Date.parse(line.at) >= since)
  }, [history, arrived, minutes])

  const connection: Connection = { state: running ? 'live' : 'paused' }

  const [windowMinutes, setWindowMinutes] = useState(DEFAULT_SEARCH_WINDOW_MINUTES)
  const [floor, setFloor] = useState<SearchLevel>(DEFAULT_SEARCH_LEVEL)
  const [text, setText] = useState('')
  const [debouncedText, setDebouncedText] = useState('')
  const [view, setView] = useState<ResultView>('lines')
  // Where the window ends. Moves only when the reader runs the search again.
  const [searchedAt, setSearchedAt] = useState(openedAt)

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedText(text), TEXT_DEBOUNCE_MS)
    return () => clearTimeout(timeout)
  }, [text])

  const query = useMemo(
    () => ({ now: searchedAt, windowMinutes, floor, text: debouncedText }),
    [searchedAt, windowMinutes, floor, debouncedText]
  )
  const result = useMemo(
    () => searchLogs(events, query, deployment.id),
    [events, query, deployment.id]
  )
  const group = useMemo(
    () => (view === 'signatures' ? groupLogs(events, query) : undefined),
    [events, query, view]
  )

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
          isLoading={false}
        />
      ) : (
        <PageLogsSearch
          scopeLabel={deployment.name}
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
          isLoading={false}
          elapsedMs={22 + result.total_hits / 60}
          errorStatus={null}
          groupResult={group}
          isGrouping={false}
          groupErrorStatus={null}
          actions={actions}
          windowFrom={searchedAt - windowMinutes * MINUTE}
          windowTo={searchedAt}
        />
      )}
    </SectionPage>
  )
}
