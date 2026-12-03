import { useMemo, useState } from 'react'

import { useDeployment, useTraceDetail, useTraces } from '@/api/deployment.api'
import { useRealms } from '@/api/shared.api'
import { Box, Callout, CopyButton, EmptyState, SectionTitle, Stats } from '@/components/mockup'
import { toast } from '@/components/mockup/layer'
import { NavLink } from '@/components/shell/nav-link'
import { PageHeader } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { ErrorState, Loading } from './query-state'
import { ID } from '@/domain/shared/data/ids'
import { deploymentPath, go, realmPath, withSearch } from '@/lib/nav'
import { fmt } from '@/lib/seeded'

import { toSpans, toTraces } from '../../adapters/traces'
import { formatClock, formatMs } from '../../logic/format'
import {
  baseTraces,
  DURATION_BUCKETS,
  listTraces,
  percentile,
  selectedTrace,
} from '../../logic/traces'
import { omitDefault, TRACES_STEP, type TracesSearch } from '../../search'
import {
  DurationHistogram,
  SpanDetail,
  TraceFilters,
  TraceTable,
  Waterfall,
} from '../ui/traces-parts'

type Props = {
  orgId: string
  deploymentId: string
  search: TracesSearch
  onSearch: (patch: Partial<TracesSearch>, replace?: boolean) => void
}

export function TracesFeature({ orgId, deploymentId, search, onSearch }: Props) {
  const deployment = useDeployment(deploymentId)
  const realms = useRealms().data
  const traceQuery = useTraces(deploymentId)
  const traceData = traceQuery.data
  const q = search.q ?? ''
  const status = search.status ?? 'all'
  const sort = search.sort ?? 'dur'
  const bucket = search.bucket ?? null
  const [text, setText] = useState(q)
  const [syncedQ, setSyncedQ] = useState(q)
  if (syncedQ !== q) {
    setSyncedQ(q)
    setText(q)
  }

  const traces = useMemo(() => toTraces(traceData?.hits ?? []), [traceData])
  const end = traceData?.end ?? 0
  const filtered = useMemo(() => baseTraces(traces, q, status), [traces, q, status])
  const list = useMemo(
    () => listTraces(traces, { q, status, bucket, sort }),
    [traces, q, status, bucket, sort]
  )
  const counts = DURATION_BUCKETS.map(
    (b) => filtered.filter((t) => t.duration >= b.lo && t.duration < b.hi).length
  )

  const current = selectedTrace(list, search.trace)
  const currentIndex = current ? list.indexOf(current) : -1
  const requested = search.limit ?? TRACES_STEP
  const limit = currentIndex >= requested ? list.length : requested
  const shown = list.slice(0, limit)

  const detail = useTraceDetail(current?.id)
  const spans = useMemo(() => toSpans(detail.data ?? []), [detail.data])

  if (traceQuery.error) {
    return (
      <>
        <PageHeader title='Traces' description='Requests that crossed this deployment.' />
        <ErrorState error={traceQuery.error} onRetry={() => void traceQuery.refetch()} />
      </>
    )
  }
  if (!traceData) return <Loading />

  const durations = traces.map((t) => t.duration)
  const errors = traces.filter((t) => t.status !== 'ok').length
  const p95 = percentile(durations, 0.95)
  const filter = (patch: Partial<TracesSearch>) => onSearch({ ...patch, limit: undefined })
  const clear = () =>
    onSearch({ q: undefined, status: undefined, bucket: undefined, limit: undefined })
  const name = deployment?.name ?? ''
  const realmId = realms?.find((r) => r.deploymentId === deploymentId)?.id ?? ID.realm.customers

  const spanIndex = Math.min(search.span ?? 0, spans.length - 1)
  const span = spans[spanIndex]

  return (
    <>
      <PageHeader title='Traces' description={`Requests that crossed ${name} in the last hour.`} />
      <Stats
        items={[
          { label: 'sampled requests', value: fmt(traces.length), sub: 'last hour' },
          { label: 'p50', value: formatMs(percentile(durations, 0.5)), sub: 'median' },
          {
            label: 'p95',
            value: formatMs(p95),
            sub: p95 > 800 ? 'above the 800 ms target' : 'under 800 ms',
            tone: p95 > 800 ? 'wa' : 'ok',
          },
          {
            label: 'errors',
            value: fmt(errors),
            sub: `${traces.length ? ((errors / traces.length) * 100).toFixed(1) : '0.0'}% of requests`,
            tone: errors ? 'er' : undefined,
          },
        ]}
      />
      <div className='mt-6' />
      <DurationHistogram
        counts={counts}
        selected={bucket}
        onSelect={(i) => filter({ bucket: bucket === i ? undefined : i })}
      />
      <TraceFilters
        query={text}
        status={status}
        sort={sort}
        counts={{
          all: traces.length,
          err: errors,
          slow: traces.filter((t) => t.duration >= 500).length,
        }}
        onQuery={(value) => {
          setText(value)
          onSearch({ q: value || undefined, limit: undefined }, true)
        }}
        onStatus={(value) => filter({ status: omitDefault(value, 'all') })}
        onSort={(value) => filter({ sort: omitDefault(value, 'dur') })}
      />
      <Box>
        {list.length ? (
          <>
            <TraceTable
              rows={shown}
              selectedId={current?.id}
              max={Math.max(1, ...list.map((t) => t.duration))}
              onSelect={(id) => onSearch({ trace: id, span: undefined })}
            />
            {list.length > limit ? (
              <div className='border-t border-border p-4 text-center'>
                <Button size='sm' className='h-9' onClick={() => onSearch({ limit: list.length })}>
                  Show all {list.length}
                </Button>
              </div>
            ) : null}
          </>
        ) : (
          <EmptyState>
            {traces.length ? 'No request matches.' : 'No request in the last hour.'}{' '}
            <Button size='sm' onClick={clear}>
              Clear filters
            </Button>
          </EmptyState>
        )}
      </Box>
      {current && span ? (
        <>
          <SectionTitle
            title='Waterfall'
            description={
              <>
                <span className='font-mono'>{current.op}</span> · {formatMs(current.duration)} ·{' '}
                {formatClock(current.t, true)}
              </>
            }
            actions={
              <>
                <CopyButton
                  value={current.id}
                  label={`trace ${current.id.slice(0, 8)}`}
                  onCopied={() => toast('Copied')}
                />
                <Button
                  size='sm'
                  onClick={() => {
                    const recent = end - current.t < 9e5
                    go(
                      withSearch(deploymentPath(orgId, deploymentId, 'observability/logs'), {
                        q: `trace=${current.id}`,
                        ...(recent ? {} : { range: '1h' }),
                      })
                    )
                  }}
                >
                  Logs for this trace
                </Button>
              </>
            }
          />
          <div className='grid grid-cols-[minmax(0,1fr)_360px] items-start gap-6 max-[1100px]:grid-cols-1'>
            <Waterfall
              spans={spans}
              duration={current.duration}
              selected={spanIndex}
              onSelect={(i) => onSearch({ span: i === 0 ? undefined : i })}
            />
            <SpanDetail
              span={span}
              duration={current.duration}
              index={spanIndex}
              total={spans.length}
            />
          </div>
          {current.smtp ? (
            <Callout tone='er' icon='alert' className='mt-6'>
              <div className='flex flex-wrap items-center gap-3'>
                <div className='min-w-0 flex-1'>
                  The verification email took{' '}
                  {formatMs(spans.find((x) => x.service === 'smtp')?.duration ?? 0)} on the shared
                  relay and the request timed out. Use your own email provider.
                </div>
                <Button size='sm' asChild>
                  <NavLink dest={realmPath(orgId, deploymentId, realmId, 'branding/email')}>
                    Email provider
                  </NavLink>
                </Button>
              </div>
            </Callout>
          ) : null}
        </>
      ) : null}
    </>
  )
}
