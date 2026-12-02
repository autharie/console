import { useEffect, useMemo, useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { SectionPage } from '@/components/layout/page'
import { ORGANISATION_ID } from '@/data/ids'
import { deploymentFor } from '@/data/observability/deployment'
import { MINUTE } from '@/data/observability/seeded'
import { searchTraces, traceCorpus } from '@/data/observability/traces'
import { PageTracesSearch } from '@/domain/traces/pages/ui/page-traces-search'
import { DEFAULT_TRACE_WINDOW_MINUTES } from '@/domain/traces/search'

const TEXT_DEBOUNCE_MS = 300

export function TracesPage() {
  const { deploymentId } = useParams({ strict: false }) as { deploymentId?: string }
  const deployment = deploymentFor(deploymentId)
  const corpus = useMemo(() => traceCorpus(deployment.id), [deployment.id])

  const [windowMinutes, setWindowMinutes] = useState(DEFAULT_TRACE_WINDOW_MINUTES)
  const [serviceName, setServiceName] = useState('')
  const [statusCode, setStatusCode] = useState('')
  const [text, setText] = useState('')
  const [debouncedText, setDebouncedText] = useState('')
  // Where the window ends. Moves only when the reader runs the search again.
  const [searchedAt, setSearchedAt] = useState(() => Date.now())

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedText(text), TEXT_DEBOUNCE_MS)
    return () => clearTimeout(timeout)
  }, [text])

  const result = useMemo(
    () =>
      searchTraces(corpus, {
        now: searchedAt,
        windowMinutes,
        serviceName,
        statusCode,
        text: debouncedText,
      }),
    [corpus, searchedAt, windowMinutes, serviceName, statusCode, debouncedText]
  )

  return (
    <SectionPage title='Traces' description="A 30-day stored search of this deployment's spans.">
      <PageTracesSearch
        scopeLabel={deployment.name}
        organisationId={ORGANISATION_ID}
        windowMinutes={windowMinutes}
        onWindowChange={setWindowMinutes}
        serviceName={serviceName}
        onServiceNameChange={setServiceName}
        statusCode={statusCode}
        onStatusCodeChange={setStatusCode}
        text={text}
        onTextChange={setText}
        onRun={() => setSearchedAt(Date.now())}
        result={result}
        isLoading={false}
        elapsedMs={14 + result.total_hits / 40}
        errorStatus={null}
        windowFrom={searchedAt - windowMinutes * MINUTE}
        windowTo={searchedAt}
      />
    </SectionPage>
  )
}
