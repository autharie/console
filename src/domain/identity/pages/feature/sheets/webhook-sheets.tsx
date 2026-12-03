import {
  createEndpoint,
  saveEndpoint,
  sendTestEvent,
  useDeliveries,
  useEndpoints,
  useIdentityUsers,
} from '@/api/identity.api'
import {
  Box,
  Callout,
  CopyButton,
  DataTable,
  Field,
  Icon,
  RowList,
  SectionTitle,
  StatusDot,
} from '@/components/mockup'
import { closeLayer, confirmByKey, openSheetByKey, runPick, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { fmt } from '@/lib/seeded'

import { hostOf, randomToken } from '../../../lib/text'
import {
  cumulativeDelay,
  deliveryDate,
  deliveryMinute,
  deliveryLabel,
  deliveryPayload,
  deliveryResponse,
  deliveryTime,
  effectiveRetry,
  endpointHealth,
  formatDuration,
  formatSeconds,
  deliveryRef,
  relativeTime,
  replayTargets,
  secretTail,
  withinRetention,
} from '../../../lib/webhooks'
import { CodeBlock, CodeKey, Mono, Muted, Spacer, Subtle } from '../../ui/form'
import { REDO_PATH } from '../../ui/paths'
import { DeliveryStatusDot } from '../../ui/webhooks-head'
import { reportErrors } from '../form-state'
import { SheetShell, SubmitFooter } from '../sheet-kit'
import type { Endpoint } from '../../../types'
import { useEndpointForm, validateEndpoint } from './endpoint-draft'
import { EndpointFields } from './endpoint-form'
import { secretNotice } from './secret-notice'

export function NewEndpointSheet() {
  const endpoints = useEndpoints().data ?? []
  const form = useEndpointForm(null)

  const submit = async () => {
    const result = validateEndpoint(form.values, null, endpoints)
    if (!result.ok) {
      if (result.toast) reportErrors(result.errors, form.setErrors)
      else form.setErrors(result.errors)
      return
    }
    const created = await createEndpoint(result.draft)
    openSheetByKey(`hook:${created.id}`)
    secretNotice(`whsec_${randomToken(24)}`)
    toast('Endpoint added')
  }

  return (
    <SheetShell
      sheetKey='newhook'
      title='Add endpoint'
      footer={<SubmitFooter label='Add endpoint' onSubmit={submit} />}
    >
      <EndpointFields form={form} />
      <div className='mt-6' />
      <Callout tone='neutral' icon='info'>
        A signing secret is created with the endpoint and shown once. Check the{' '}
        <Mono>Autharie-Signature</Mono> header before trusting a call.
      </Callout>
    </SheetShell>
  )
}

export function EndpointSheet({ id }: { id: string }) {
  const endpoint = useEndpoints().data?.find((e) => e.id === id)
  if (!endpoint) return null
  return <EndpointEditor key={endpoint.id} endpoint={endpoint} />
}

function EndpointEditor({ endpoint }: { endpoint: Endpoint }) {
  const endpoints = useEndpoints().data ?? []
  const deliveries = useDeliveries().data ?? []
  const form = useEndpointForm(endpoint)
  const mine = deliveries.filter((d) => d.endpointId === endpoint.id)
  const targets = replayTargets(withinRetention(mine))
  const health = endpointHealth(endpoint, deliveries)

  const submit = async () => {
    const result = validateEndpoint(form.values, endpoint, endpoints)
    if (!result.ok) {
      if (result.toast) reportErrors(result.errors, form.setErrors)
      else form.setErrors(result.errors)
      return
    }
    await saveEndpoint(endpoint.id, result.draft)
    closeLayer()
    toast('Endpoint saved')
  }

  const masked = `whsec_••••••••${secretTail(endpoint.id)}`
  return (
    <SheetShell
      sheetKey={`hook:${endpoint.id}`}
      title={
        <>
          {endpoint.name || 'Webhook endpoint'}{' '}
          <StatusDot tone={health.tone}>{health.label}</StatusDot>
        </>
      }
      footer={
        <SubmitFooter
          label='Save'
          onSubmit={submit}
          left={
            <>
              <Button
                variant='outlineDanger'
                onClick={() => confirmByKey(`delhook:${endpoint.id}`)}
              >
                Delete
              </Button>
              <Button
                variant='ghost'
                onClick={async () => {
                  if (!endpoint.enabled) {
                    toast('This endpoint is disabled. Enable it to send a test.')
                    return
                  }
                  const sent = await sendTestEvent(endpoint.id)
                  if (sent) toast(`Test event sent · ${deliveryLabel(sent)}`)
                }}
              >
                Send test event
              </Button>
            </>
          }
        />
      }
    >
      <EndpointFields form={form} />
      <Field label='Signing secret' hint='Rotation keeps the old secret valid for 24 h.'>
        <div className='flex flex-wrap items-center gap-3'>
          <CopyButton value={masked} strong onCopied={() => toast('Copied')} />
          <Button size='sm' onClick={() => confirmByKey(`rotatehook:${endpoint.id}`)}>
            Rotate…
          </Button>
        </div>
      </Field>
      <SectionTitle
        title='Recent deliveries'
        actions={
          mine.length ? (
            <Button size='sm' variant='ghost' onClick={() => runPick(`act:hookdel:${endpoint.id}`)}>
              View all {fmt(mine.length)}
            </Button>
          ) : undefined
        }
      />
      {targets.length ? (
        <Callout tone='er' icon='alert' className='mb-3 items-center'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <div className='flex-1'>
              <b className='font-medium'>{targets.length}</b> failed deliveries in the last 14 days.
              Click one to run it alone, or replay them all.
            </div>
            <Button size='sm' onClick={() => confirmByKey(`replayhook:${endpoint.id}`)}>
              <Icon d={REDO_PATH} />
              Replay {targets.length}
            </Button>
          </div>
        </Callout>
      ) : null}
      {mine.length ? (
        <Box>
          <DataTable
            dense
            rows={mine.slice(0, 5)}
            rowKey={(d) => d.id}
            onRowClick={(d) => openSheetByKey(`del:${d.id}`)}
            columns={[
              { key: 'date', header: 'Date', cell: (d) => <Mono>{deliveryMinute(d.at)}</Mono> },
              { key: 'event', header: 'Event', cell: (d) => <Mono>{d.event}</Mono> },
              { key: 'status', header: 'Status', cell: (d) => <DeliveryStatusDot delivery={d} /> },
            ]}
          />
        </Box>
      ) : (
        <Box>
          <div className='px-5 py-8 text-center text-[13.5px] text-muted-foreground'>
            No delivery yet. Send a test event to check the endpoint answers 2xx.
          </div>
        </Box>
      )}
    </SheetShell>
  )
}

export function DeliverySheet({ id }: { id: string }) {
  const deliveries = useDeliveries().data
  const endpoints = useEndpoints().data
  const users = useIdentityUsers().data
  const delivery = deliveries?.find((d) => d.id === id)
  const endpoint = endpoints?.find((e) => e.id === delivery?.endpointId)
  if (!delivery || !endpoint || !users?.length) return null
  const policy = effectiveRetry(endpoint.retry)
  const user = users[delivery.userIndex % users.length]
  const tries = Array.from({ length: delivery.attempts }, (_, k) => ({
    number: k + 1,
    at: delivery.at + cumulativeDelay(policy, k) * 1000,
    last: k === delivery.attempts - 1,
  }))
  const response = deliveryResponse(delivery)
  const replayLabel =
    delivery.status === 'wa' ? 'Retry now' : delivery.replays ? 'Replay again' : 'Replay'
  const original = delivery.replayOf
  return (
    <SheetShell
      sheetKey={`del:${id}`}
      title={
        <>
          <CodeKey>{delivery.event}</CodeKey> <DeliveryStatusDot delivery={delivery} />
        </>
      }
      footer={
        <>
          <Button variant='ghost' onClick={() => openSheetByKey(`hook:${endpoint.id}`)}>
            Open endpoint
          </Button>
          <Button
            variant={delivery.status === 'ok' ? 'default' : 'pri'}
            onClick={() => confirmByKey(`replay:${id}`)}
          >
            {replayLabel}
          </Button>
          <Spacer />
          <Button onClick={closeLayer}>Close</Button>
        </>
      }
    >
      <Box>
        <RowList
          rows={[
            {
              label: 'Date',
              value: (
                <>
                  {deliveryDate(delivery.at)} <Subtle>· {relativeTime(delivery.at)}</Subtle>
                </>
              ),
            },
            {
              label: 'Endpoint',
              value: (
                <>
                  {endpoint.name ? <b className='font-medium'>{endpoint.name}</b> : null}
                  <div>
                    <CopyButton
                      value={endpoint.url}
                      label={hostOf(endpoint.url)}
                      strong
                      onCopied={() => toast('Copied')}
                    />
                  </div>
                </>
              ),
            },
            { label: 'Duration', value: formatDuration(delivery.ms) },
            { label: 'Attempts', value: `${delivery.attempts} of ${policy.att}` },
            {
              label: 'Delivery ID',
              value: (
                <CopyButton
                  value={deliveryRef(delivery.id)}
                  strong
                  onCopied={() => toast('Copied')}
                />
              ),
            },
            ...(original
              ? [
                  {
                    label: 'Replay of',
                    value: (
                      <CopyButton
                        value={deliveryRef(original)}
                        strong
                        onCopied={() => toast('Copied')}
                      />
                    ),
                  },
                ]
              : []),
            ...(delivery.replays
              ? [
                  {
                    label: 'Replayed',
                    value: (
                      <>
                        {delivery.replays} time{delivery.replays > 1 ? 's' : ''} · last result{' '}
                        {delivery.replayResult === 'ok' ? (
                          <span className='text-ok'>succeeded</span>
                        ) : (
                          <span className='text-er'>failed</span>
                        )}
                      </>
                    ),
                  },
                ]
              : []),
          ]}
        />
      </Box>
      {delivery.attempts > 1 || delivery.status === 'er' ? (
        <>
          <SectionTitle
            title='Attempts'
            description={`Up to ${policy.att} attempts, backing off from ${formatSeconds(policy.base)} to ${formatSeconds(policy.max)}.`}
          />
          <Box>
            <DataTable
              dense
              rows={tries}
              rowKey={(t) => t.number}
              columns={[
                { key: 'n', header: 'Attempt', cell: (t) => `#${t.number}` },
                { key: 'time', header: 'Time', cell: (t) => <Mono>{deliveryTime(t.at)}</Mono> },
                {
                  key: 'result',
                  header: 'Result',
                  cell: (t) =>
                    t.last ? (
                      <DeliveryStatusDot delivery={delivery} />
                    ) : (
                      <StatusDot tone='er'>
                        {deliveryLabel({ status: 'er', code: delivery.code })}
                      </StatusDot>
                    ),
                },
              ]}
            />
          </Box>
        </>
      ) : null}
      <SectionTitle title='Request' />
      <CodeBlock>
        {`POST ${endpoint.url}\nContent-Type: application/json\nAutharie-Signature: t=${Math.round(delivery.at / 1000)},v1=9f2c…e41a\nAutharie-Event: ${delivery.event}\n\n${deliveryPayload(delivery, user)}`}
      </CodeBlock>
      <SectionTitle title='Response' />
      <div className='mb-2'>
        <DeliveryStatusDot delivery={delivery} />
      </div>
      <CodeBlock>{response || <Muted>No response: the connection timed out.</Muted>}</CodeBlock>
    </SheetShell>
  )
}
