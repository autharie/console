import { useState } from 'react'

import {
  replayDeliveries,
  useBindIdentityClient,
  useDeliveries,
  useEndpoints,
} from '@/api/identity.api'
import { useDeployments } from '@/api/shared.api'
import { Menu, confirmDialog, toast } from '@/components/mockup/layer'
import { go, realmPath } from '@/lib/nav'
import { NOW } from '@/lib/seeded'

import {
  deliveryWindow,
  endpointHealth,
  endpointName,
  inWindow,
  lastDelivery,
  replayTargets,
  summarizeReplays,
  withinRetention,
} from '../../lib/webhooks'
import { rangeLabel } from '../../lib/series'
import type { DeliveryRange } from '../../types'
import { DeliveriesPage, type StatusFilter } from '../ui/deliveries-page'
import { EndpointsPage } from '../ui/endpoints-page'
import { WebhooksHead, type WebhookTab } from '../ui/webhooks-head'
import { paging, useRealmIds } from './hooks'
import { parseDeliveries, parsePage } from './search'
import { useSearchState, useSheetFromUrl } from './url'

function useWebhookData() {
  const endpoints = useEndpoints().data ?? []
  const deliveries = useDeliveries().data ?? []
  const live = deliveries.filter((d) => endpoints.some((e) => e.id === d.endpointId))
  return { endpoints, deliveries, live }
}

function useWebhooksHead(tab: WebhookTab, onAdd: () => void) {
  const { orgId, deploymentId, realmId } = useRealmIds()
  const { endpoints, live } = useWebhookData()
  const deployment = useDeployments().data?.find((d) => d.id === deploymentId)
  return (
    <WebhooksHead
      tab={tab}
      endpointCount={endpoints.length}
      deliveryCount={withinRetention(live).length}
      dep={deployment?.name ?? ''}
      onTab={(next) =>
        go(
          realmPath(
            orgId,
            deploymentId,
            realmId,
            next === 'endpoints' ? 'webhooks' : 'webhooks/deliveries'
          )
        )
      }
      onAdd={onAdd}
    />
  )
}

export function WebhooksFeature() {
  useBindIdentityClient()
  const [search, update] = useSearchState(parsePage)
  useSheetFromUrl(search.sheet)
  const { endpoints, deliveries } = useWebhookData()
  const head = useWebhooksHead('endpoints', () => update({ sheet: 'newhook' }))
  const page = paging(endpoints, search, update)
  const dayAgo = NOW.getTime() - 864e5

  const rows = page.rows.map((endpoint) => ({
    endpoint,
    health: endpointHealth(endpoint, deliveries),
    rate: (() => {
      const recent = deliveries.filter(
        (d) => d.endpointId === endpoint.id && d.at >= dayAgo && d.status !== 'wa'
      )
      return recent.length
        ? Math.round((recent.filter((d) => d.status === 'ok').length / recent.length) * 100)
        : null
    })(),
    last: lastDelivery(endpoint.id, deliveries),
  }))
  const banners = endpoints
    .filter((e) => endpointHealth(e, deliveries).tone === 'er')
    .map((endpoint) => ({
      endpoint,
      last: lastDelivery(endpoint.id, deliveries),
      failed: deliveries.filter(
        (d) => d.endpointId === endpoint.id && d.status === 'er' && d.at >= dayAgo
      ).length,
    }))

  return (
    <>
      {head}
      <EndpointsPage
        rows={rows}
        banners={banners}
        total={page.total}
        page={page.page}
        pageSize={page.pageSize}
        onPage={page.onPage}
        onPageSize={page.onPageSize}
        onOpen={(e) => update({ sheet: `hook:${e.id}` })}
        onAdd={() => update({ sheet: 'newhook' })}
        renderMenu={(endpoint, anchor) => (
          <Menu
            anchor={anchor}
            items={[
              { label: 'Edit', pick: `sh:hook:${endpoint.id}` },
              { label: 'Send test event', pick: `act:testhook:${endpoint.id}` },
              { label: 'View deliveries', pick: `act:hookdel:${endpoint.id}` },
              {
                label: endpoint.enabled ? 'Disable' : 'Enable',
                pick: `act:togglehook:${endpoint.id}`,
              },
              null,
              { label: 'Delete…', pick: `cf:delhook:${endpoint.id}`, danger: true },
            ]}
          />
        )}
      />
    </>
  )
}

const RANGE_DEFAULT: DeliveryRange = '14d'

export function DeliveriesFeature() {
  useBindIdentityClient()
  const [search, update] = useSearchState(parseDeliveries)
  useSheetFromUrl(search.sheet)
  const { endpoints, live } = useWebhookData()
  const head = useWebhooksHead('deliveries', () => update({ sheet: 'newhook' }))
  const [chosen, setChosen] = useState<string[]>([])

  const endpointId =
    search.endpoint && endpoints.some((e) => e.id === search.endpoint) ? search.endpoint : 'all'
  const status: StatusFilter = search.status ?? 'all'
  const range = search.range ?? RANGE_DEFAULT
  const window = deliveryWindow(range, search.from, search.to)
  const base = inWindow(
    live.filter((d) => endpointId === 'all' || d.endpointId === endpointId),
    window
  )
  const list = base.filter((d) => status === 'all' || d.status === status)
  const page = paging(list, search, update)
  const count = (s: StatusFilter) => base.filter((d) => d.status === s).length
  const selected = chosen.filter((id) =>
    live.some((d) => d.id === id && (d.status === 'er' || d.status === 'wa'))
  )

  const rows = page.rows.flatMap((delivery) => {
    const endpoint = endpoints.find((e) => e.id === delivery.endpointId)
    return endpoint ? [{ delivery, endpoint }] : []
  })
  const targets = replayTargets(base)
  const from = (page.page - 1) * page.pageSize + 1

  const reset = (patch: Parameters<typeof update>[0]) => update(patch, { resetPage: true })

  const confirmReplay = (ids: string[], title: string, body: string, label: string) =>
    confirmDialog({
      title,
      body,
      confirmLabel: label,
      onConfirm: async () => {
        const summary = await replayDeliveries(ids)
        setChosen([])
        toast(summarizeReplays(summary))
      },
    })

  const replayAll = () => {
    const names = [
      ...new Set(
        targets.flatMap((d) => {
          const endpoint = endpoints.find((e) => e.id === d.endpointId)
          return endpoint ? [endpointName(endpoint)] : []
        })
      ),
    ]
    confirmReplay(
      targets.map((d) => d.id).reverse(),
      `Replay ${targets.length} failed deliveries?`,
      `They are sent again, oldest first, to ${names.join(', ')}. The original attempts stay in the history. Deliveries to a disabled endpoint are skipped.`,
      `Replay ${targets.length}`
    )
  }

  const replaySelected = () =>
    confirmReplay(
      [...selected].reverse(),
      `Replay ${selected.length} selected ${selected.length > 1 ? 'deliveries' : 'delivery'}?`,
      'They are sent again, oldest first, to their endpoints. The original attempts stay in the history. Deliveries to a disabled endpoint are skipped.',
      `Replay ${selected.length}`
    )

  return (
    <>
      {head}
      <DeliveriesPage
        endpoints={endpoints}
        endpointId={endpointId}
        status={status}
        range={range}
        from={search.from}
        to={search.to}
        rangeLabel={rangeLabel(range, search.from, search.to)}
        counts={{ all: base.length, ok: count('ok'), er: count('er'), wa: count('wa') }}
        replayableCount={targets.length}
        rows={rows}
        selected={selected}
        page={page.page}
        pages={page.pageCount}
        pageSize={page.pageSize}
        total={page.total}
        from_={from}
        to_={from - 1 + page.rows.length}
        onEndpoint={(id) => reset({ endpoint: id === 'all' ? undefined : id })}
        onStatus={(next) => reset({ status: next === 'all' ? undefined : next })}
        onRange={(next) =>
          reset({
            range: next === RANGE_DEFAULT ? undefined : next,
            from: undefined,
            to: undefined,
          })
        }
        onCustomRange={(a, b) => reset({ range: 'custom', from: a, to: b })}
        onPage={page.onPage}
        onPageSize={page.onPageSize}
        onReset={() => reset({ status: undefined })}
        onToggle={(id, on) =>
          setChosen(on ? [...new Set([...selected, id])] : selected.filter((s) => s !== id))
        }
        onTogglePage={(on) => {
          const ids = rows.filter((r) => r.delivery.status !== 'ok').map((r) => r.delivery.id)
          setChosen(
            on ? [...new Set([...selected, ...ids])] : selected.filter((s) => !ids.includes(s))
          )
        }}
        onClear={() => setChosen([])}
        onReplayAll={replayAll}
        onReplaySelected={replaySelected}
        onOpen={(d) => update({ sheet: `del:${d.id}` })}
      />
    </>
  )
}
