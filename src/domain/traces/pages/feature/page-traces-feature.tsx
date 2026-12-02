import { useEffect, useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { useGetDeployments } from '@/api/deployment.api'
import { useSearchTraces } from '@/api/traces.api'
import { SectionPage } from '@/components/layout/page'
import { ORGANISATION_ID } from '@/data/ids'
import { MINUTE } from '@/data/observability/seeded'
import { DEFAULT_TRACE_WINDOW_MINUTES } from '../../search'
import { PageTracesSearch } from '../ui/page-traces-search'

const TEXT_DEBOUNCE_MS = 300

export default function PageTracesFeature() {
  const { deploymentId } = useParams({ strict: false }) as { deploymentId?: string }
  const deployments = useGetDeployments()
  const deployment =
    deployments.data?.find((entry) => entry.id === deploymentId) ?? deployments.data?.[0]

  const [windowMinutes, setWindowMinutes] = useState(DEFAULT_TRACE_WINDOW_MINUTES)
  const [serviceName, setServiceName] = useState('')
  const [statusCode, setStatusCode] = useState('')
  const [text, setText] = useState('')
  const [debouncedText, setDebouncedText] = useState('')
  const [searchedAt, setSearchedAt] = useState(() => Date.now())

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedText(text), TEXT_DEBOUNCE_MS)
    return () => clearTimeout(timeout)
  }, [text])

  const search = useSearchTraces(deployment?.id ?? '', {
    now: searchedAt,
    windowMinutes,
    serviceName,
    statusCode,
    text: debouncedText,
  })
  const result = search.data

  return (
    <SectionPage title='Traces' description="A 30-day stored search of this deployment's spans.">
      <PageTracesSearch
        scopeLabel={deployment?.name ?? ''}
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
        isLoading={deployments.isLoading || search.isLoading}
        elapsedMs={result ? 14 + result.total_hits / 40 : null}
        errorStatus={null}
        windowFrom={searchedAt - windowMinutes * MINUTE}
        windowTo={searchedAt}
      />
    </SectionPage>
  )
}
