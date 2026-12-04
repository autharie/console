import { useState, type ReactNode } from 'react'

import { Box, DataTable, Tag, type Column } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import { Switch } from '@/components/ui/switch'
import type { Tenant } from '@/domain/shared/types'
import type { TenantTab } from '../../search'
import type { LimitRow } from '../../adapters/limits'
import {
  BackLink,
  DetailHeader,
  DetailTitle,
  EmptyRow,
  Mono,
  NameCell,
  Status,
  Subtle,
} from './cells'

export type TenantDeploymentRow = {
  id: string
  name: string
  dataPlane: string
  offer: string
  status: Tenant['status']
  label: string
  lastArchive: string
}

export type TenantOfferRow = { name: string; price: string; available: boolean }

type Props = {
  tenant: Tenant
  tab: TenantTab
  onTab: (tab: TenantTab) => void
  onBack: () => void
  onBehalf: () => void
  onSuspend: () => void
  onReactivate: () => void
  deployments: TenantDeploymentRow[]
  offers: TenantOfferRow[]
  onOffer: (index: number, on: boolean) => void
  limits: LimitRow[]
  onSaveLimits: (values: Record<string, string>) => void
  features: ReactNode
}

const deploymentColumns: Column<TenantDeploymentRow>[] = [
  { key: 'name', header: 'Deployment', cell: (d) => <NameCell name={d.name} /> },
  {
    key: 'dp',
    header: 'Data plane',
    hideOnMobile: true,
    cell: (d) => <Mono muted>{d.dataPlane}</Mono>,
  },
  { key: 'offer', header: 'Offer', hideOnMobile: true, cell: (d) => d.offer },
  { key: 'status', header: 'Status', cell: (d) => <Status code={d.status} label={d.label} /> },
  {
    key: 'archive',
    header: 'Last archive',
    align: 'right',
    hideOnMobile: true,
    cell: (d) => <Subtle>{d.lastArchive}</Subtle>,
  },
]

function Quotas({
  limits,
  onSave,
}: {
  limits: LimitRow[]
  onSave: (values: Record<string, string>) => void
}) {
  const [values, setValues] = useState<Record<string, string>>({})
  return (
    <Box title='Limits for this organisation'>
      <div className='p-4'>
        <p className='m-0 mb-4 text-[13px] text-muted-foreground'>
          Overrides the plan defaults. Leave a field empty to use the default.
        </p>
        {limits.map((q) => (
          <div
            key={q.key}
            className='mb-3 grid grid-cols-2 items-center gap-x-4 max-sm:grid-cols-1'
          >
            <span>
              {q.label}
              <span className='block text-[12.5px]/[18px] text-subtle'>{q.sub}</span>
            </span>
            <Input
              value={values[q.key] ?? q.value}
              onChange={(e) => setValues((cur) => ({ ...cur, [q.key]: e.target.value }))}
              placeholder='Default'
              aria-label={q.label}
            />
          </div>
        ))}
        <Button variant='pri' onClick={() => onSave(values)}>
          Save limits
        </Button>
      </div>
    </Box>
  )
}

export function TenantPage(p: Props) {
  const { tenant } = p
  const offerColumns: Column<TenantOfferRow & { index: number }>[] = [
    { key: 'offer', header: 'Offer', cell: (o) => o.name },
    { key: 'price', header: 'Price', align: 'right', cell: (o) => o.price },
    {
      key: 'available',
      header: 'Available',
      cell: (o) => (
        <Switch
          checked={o.available}
          aria-label={o.name}
          onCheckedChange={(on) => p.onOffer(o.index, on)}
        />
      ),
    },
  ]
  return (
    <>
      <DetailHeader
        title={
          <DetailTitle
            back={<BackLink label='← Organisations' onClick={p.onBack} />}
            title={
              <>
                {tenant.name}{' '}
                <Tag tone={tenant.status === 'ok' ? 'ok' : tenant.status === 'er' ? 'er' : 'wa'}>
                  {tenant.statusLabel}
                </Tag>
              </>
            }
            sub={
              <>
                {tenant.plan} · {tenant.deployments} deployments · {tenant.members} members ·{' '}
                <span className='font-mono text-[12.5px]'>{tenant.slug}</span>
              </>
            }
          />
        }
        actions={
          <>
            <Button onClick={p.onBehalf}>Act on behalf…</Button>
            {tenant.status === 'er' ? (
              <Button variant='pri' onClick={p.onReactivate}>
                Reactivate
              </Button>
            ) : (
              <Button variant='outlineDanger' onClick={p.onSuspend}>
                Suspend…
              </Button>
            )}
          </>
        }
      />
      <Segmented
        className='mb-4'
        value={p.tab}
        onValueChange={p.onTab}
        options={[
          { value: 'deployments', label: 'Deployments' },
          { value: 'quotas', label: 'Quotas' },
          { value: 'offers', label: 'Offers' },
          { value: 'features', label: 'Features' },
        ]}
      />
      {p.tab === 'deployments' ? (
        <Box>
          {p.deployments.length ? (
            <DataTable columns={deploymentColumns} rows={p.deployments} rowKey={(d) => d.id} />
          ) : (
            <EmptyRow>This organisation has no deployment.</EmptyRow>
          )}
        </Box>
      ) : null}
      {p.tab === 'quotas' ? <Quotas limits={p.limits} onSave={p.onSaveLimits} /> : null}
      {p.tab === 'offers' ? (
        <Box title='Offers this organisation can choose'>
          <DataTable
            columns={offerColumns}
            rows={p.offers.map((o, index) => ({ ...o, index }))}
            rowKey={(o) => o.name}
          />
        </Box>
      ) : null}
      {p.tab === 'features' ? p.features : null}
    </>
  )
}
