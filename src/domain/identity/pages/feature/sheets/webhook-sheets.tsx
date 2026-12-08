import {
  useCreateEndpoint,
  useDeliveries,
  useEndpoints,
  useRealmName,
  useSaveEndpoint,
  useWebhookEvents,
  useWebhookRealms,
} from '@/api/identity.api'
import {
  Box,
  Callout,
  CopyButton,
  EmptyState,
  DataTable,
  Field,
  Icon,
  RowList,
  SectionTitle,
  StatusDot,
} from '@/components/mockup'
import { closeLayer, openSheetByKey, runPick, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { fmt } from '@/lib/seeded'

import { isRealmAllowed } from '../../../adapters/webhook-catalog'
import { messageOf } from '../../../lib/errors'
import { hostOf } from '../../../lib/text'
import {
  deliveryDate,
  deliveryMinute,
  endpointHealth,
  clockOf,
  relativeTime,
  replayTargets,
  withinRetention,
} from '../../../lib/webhooks'
import { CodeBlock, CodeKey, Mono, Muted, Spacer, Subtle } from '../../ui/form'
import { REDO_PATH } from '../../ui/paths'
import { DeliveryStatusDot } from '../../ui/webhooks-head'
import { useEndpointActions, useReplayActions } from '../confirms'
import { reportErrors } from '../form-state'
import { ErrorNotice, SkeletonRows } from '../query-state'
import { SheetShell, SubmitFooter } from '../sheet-kit'
import type { ApiEndpoint } from '../../../types'
import { useEndpointForm, validateEndpoint } from './endpoint-draft'
import { EndpointFields } from './endpoint-form'

export function NewEndpointSheet() {
  const endpoints = useEndpoints().data ?? []
  const form = useEndpointForm(null)
  const create = useCreateEndpoint()
  const events = useWebhookEvents()
  const realms = useWebhookRealms()
  const realm = useRealmName()
  const loading = events.isLoading || realms.isLoading || realm.isLoading
  const failure = events.error ?? realms.error
  const notAllowed = Boolean(realms.data) && !isRealmAllowed(realms.data ?? [], realm.name)
  const ready = !loading && !failure && Boolean(events.data) && !notAllowed

  const submit = async () => {
    const result = validateEndpoint(form.values, null, endpoints)
    if (!result.ok) {
      if (result.toast) reportErrors(result.errors, form.setErrors)
      else form.setErrors(result.errors)
      return
    }
    try {
      const created = await create.mutateAsync(result.draft)
      openSheetByKey(`hook:${created.id}`)
      toast('Endpoint added')
    } catch (error) {
      toast(messageOf(error))
    }
  }

  return (
    <SheetShell
      sheetKey='newhook'
      title='Add endpoint'
      footer={
        <SubmitFooter
          label='Add endpoint'
          onSubmit={submit}
          disabled={create.isPending || !ready}
        />
      }
    >
      {notAllowed ? (
        <Callout tone='er' icon='alert' className='mb-4'>
          Webhooks cannot be created in this realm
          {realm.name ? (
            <>
              {' '}
              (<Mono>{realm.name}</Mono>)
            </>
          ) : null}
          . Switch to a realm that supports them.
        </Callout>
      ) : null}
      {loading ? <SkeletonRows rows={4} /> : null}
      {failure ? (
        <ErrorNotice
          error={failure}
          retry={() => {
            void events.refetch()
            void realms.refetch()
          }}
        />
      ) : null}
      {events.data ? <EndpointFields form={form} events={events.data} /> : null}
      <div className='mt-6' />
      <Callout tone='neutral' icon='info'>
        A signing secret is created with the endpoint. Reveal it from the endpoint once it is ready,
        then check the <Mono>Autharie-Signature</Mono> header before trusting a call.
      </Callout>
    </SheetShell>
  )
}

export function EndpointSheet({ id }: { id: string }) {
  const endpoint = useEndpoints().data?.find((e) => e.id === id)
  if (!endpoint) return null
  return <EndpointEditor key={endpoint.id} endpoint={endpoint} />
}

function EndpointEditor({ endpoint }: { endpoint: ApiEndpoint }) {
  const endpoints = useEndpoints().data ?? []
  const deliveries = useDeliveries().data ?? []
  const form = useEndpointForm(endpoint)
  const save = useSaveEndpoint()
  const events = useWebhookEvents()
  const actions = useEndpointActions()
  const replays = useReplayActions()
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
    try {
      await save.mutateAsync({ id: endpoint.id, draft: result.draft })
    } catch (error) {
      toast(messageOf(error))
      return
    }
    closeLayer()
    toast('Endpoint saved')
  }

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
          disabled={save.isPending || !events.data}
          left={
            <>
              <Button variant='outlineDanger' onClick={() => actions.confirmDelete(endpoint)}>
                Delete
              </Button>
            </>
          }
        />
      }
    >
      {events.isLoading ? <SkeletonRows rows={4} /> : null}
      {events.error ? (
        <ErrorNotice error={events.error} retry={() => void events.refetch()} />
      ) : null}
      {events.data ? <EndpointFields form={form} events={events.data} /> : null}
      <Field label='Signing secret' hint='Rotating replaces the secret: the old one stops working.'>
        <div className='flex flex-wrap items-center gap-3'>
          <Mono>whsec_••••••••</Mono>
          {endpoint.secretVersion ? <Subtle>v{endpoint.secretVersion}</Subtle> : null}
          <Button
            size='sm'
            disabled={!endpoint.secretVersion || actions.revealing}
            onClick={() => void actions.revealSecret(endpoint)}
          >
            {endpoint.secretVersion ? 'Reveal' : 'Being generated…'}
          </Button>
          <Button size='sm' onClick={() => actions.confirmRotate(endpoint)}>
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
            <Button size='sm' onClick={() => replays.confirmEndpoint(endpoint, targets)}>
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
            No delivery yet.
          </div>
        </Box>
      )}
    </SheetShell>
  )
}

function CloseOnly() {
  return (
    <>
      <Spacer />
      <Button onClick={closeLayer}>Close</Button>
    </>
  )
}

export function DeliverySheet({ id }: { id: string }) {
  const deliveries = useDeliveries().data
  const endpoints = useEndpoints().data
  const replays = useReplayActions()
  const delivery = deliveries?.find((d) => d.id === id)
  const endpoint = endpoints?.find((e) => e.id === delivery?.endpointId)
  if (deliveries && endpoints && (!delivery || !endpoint)) {
    return (
      <SheetShell sheetKey={`del:${id}`} title='Delivery' footer={<CloseOnly />}>
        <EmptyState>This delivery is no longer in the log.</EmptyState>
      </SheetShell>
    )
  }
  if (!delivery || !endpoint) return null
  const replayLabel = delivery.status === 'wa' ? 'Retry now' : 'Replay'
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
            onClick={() => replays.confirmOne({ delivery, endpoint })}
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
                  {deliveryDate(delivery.at)}{' '}
                  <Subtle>· {relativeTime(delivery.at, clockOf(delivery))}</Subtle>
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
            { label: 'Attempts', value: `${delivery.attempts}` },
            {
              label: 'Delivery ID',
              value: <CopyButton value={delivery.id} strong onCopied={() => toast('Copied')} />,
            },
          ]}
        />
      </Box>
      <SectionTitle title='Last answer' />
      <div className='mb-2'>
        <DeliveryStatusDot delivery={delivery} />
      </div>
      <CodeBlock>
        {delivery.api.lastError ?? <Muted>No error reported for this delivery.</Muted>}
      </CodeBlock>
      <Callout tone='neutral' icon='info' className='mt-4'>
        The request and the response body are not kept by the API.
      </Callout>
    </SheetShell>
  )
}
