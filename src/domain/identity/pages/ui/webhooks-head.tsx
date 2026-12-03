import type { ReactNode } from 'react'

import { Icon, PageHeader, StatusDot } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Segmented } from '@/components/ui/segmented'
import { cn } from '@/lib/utils'

import type { Delivery, Endpoint } from '../../types'
import { deliveryLabel } from '../../lib/webhooks'
import { hostOf } from '../../lib/text'
import { Strong, Sub } from './form'

export type WebhookTab = 'endpoints' | 'deliveries'

type WebhooksHeadProps = {
  tab: WebhookTab
  endpointCount: number
  deliveryCount: number
  dep: string
  onTab: (tab: WebhookTab) => void
  onAdd: () => void
  children?: ReactNode
}

export function WebhooksHead({
  tab,
  endpointCount,
  deliveryCount,
  dep,
  onTab,
  onAdd,
}: WebhooksHeadProps) {
  return (
    <>
      <PageHeader
        title='Webhooks'
        description={`Autharie calls these URLs when something happens in ${dep}. Every call is kept for 14 days.`}
        actions={
          <Button variant='pri' onClick={onAdd}>
            <Icon name='plus' />
            Add endpoint
          </Button>
        }
      />
      <Segmented
        className='mb-4'
        value={tab}
        onValueChange={onTab}
        options={[
          { value: 'endpoints', label: 'Endpoints', count: endpointCount },
          { value: 'deliveries', label: 'Deliveries', count: deliveryCount },
        ]}
      />
    </>
  )
}

export function DeliveryStatusDot({ delivery }: { delivery: Pick<Delivery, 'status' | 'code'> }) {
  return <StatusDot tone={delivery.status}>{deliveryLabel(delivery)}</StatusDot>
}

export function EndpointCell({ endpoint, full }: { endpoint: Endpoint; full?: boolean }) {
  if (endpoint.name) {
    return (
      <>
        <Strong>{endpoint.name}</Strong>
        <Sub mono>{full ? endpoint.url : hostOf(endpoint.url)}</Sub>
      </>
    )
  }
  return (
    <>
      <span
        className={cn(
          'font-mono text-[12.5px] [overflow-wrap:anywhere]',
          !full && 'text-muted-foreground'
        )}
      >
        {full ? endpoint.url : hostOf(endpoint.url)}
      </span>
      {full && endpoint.desc ? <Sub>{endpoint.desc}</Sub> : null}
    </>
  )
}
