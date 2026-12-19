import { useState, type ReactNode } from 'react'

import { Box, DataTable, Tag, type Column } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import { Switch } from '@/components/ui/switch'
import type { Tenant } from '@/domain/shared/types'
import type { TenantTab } from '../../search'
import type { Schemas } from '@/api/api.client'
import type { LimitRow } from '../../adapters/limits'
import { canSaveCadence, pendingText, type CadenceView } from '../../adapters/cadence'
import { CADENCE_OPTIONS, cadenceLabel, type CadenceValue } from '@/domain/shared/adapters/cadence'
import { PLAN_OPTIONS, type PlanValue } from '../../adapters/plan'
import type { QuotaRow } from '../../adapters/quota'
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
  onDeployment: (deployment: TenantDeploymentRow) => void
  onBehalf: () => void
  onSuspend: () => void
  onReactivate: () => void
  deployments: TenantDeploymentRow[]
  offers: TenantOfferRow[]
  onOffer: (index: number, on: boolean) => void
  limits: LimitRow[]
  onSaveLimits: (values: Record<string, string>) => void
  quotas: ReactNode
  currentPlan: PlanValue | undefined
  onChangePlan: (plan: PlanValue) => Promise<boolean>
  cadence: ReactNode
  revenue: ReactNode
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

export function TenantQuotas({
  rows,
  onSave,
}: {
  rows: QuotaRow[]
  onSave: (kind: Schemas.QuotaKind, raw: string) => void
}) {
  const [values, setValues] = useState<Record<string, string>>({})
  return (
    <Box title='Deployment quotas'>
      {rows.length ? (
        <div className='p-4'>
          <p className='m-0 mb-4 text-[13px] text-muted-foreground'>
            Per-deployment limits for this organisation. They override the offer defaults.
          </p>
          {rows.map((q) => (
            <div
              key={q.kind}
              className='mb-4 grid grid-cols-2 items-center gap-x-4 gap-y-2 max-sm:grid-cols-1'
            >
              <span>
                <Mono>{q.kind}</Mono> {q.description}
                <span className='block text-[12.5px]/[18px] text-subtle'>
                  Offer defaults: {q.defaults || 'none'}
                </span>
                {q.enforced ? null : (
                  <span className='block text-[12.5px]/[18px] text-subtle'>
                    This limit is not enforced yet.
                  </span>
                )}
              </span>
              <div className='flex flex-wrap items-center gap-2'>
                <Input
                  className='w-32'
                  value={values[q.kind] ?? q.value}
                  onChange={(e) => setValues((cur) => ({ ...cur, [q.kind]: e.target.value }))}
                  placeholder='Default'
                  aria-label={q.kind}
                />
                <Button variant='pri' onClick={() => onSave(q.kind, values[q.kind] ?? q.value)}>
                  Save
                </Button>
                <Button
                  onClick={() => {
                    setValues((cur) => ({ ...cur, [q.kind]: 'Unlimited' }))
                    onSave(q.kind, 'unlimited')
                  }}
                >
                  Unlimited
                </Button>
                <Button
                  onClick={() => {
                    setValues((cur) => ({ ...cur, [q.kind]: '' }))
                    onSave(q.kind, '')
                  }}
                >
                  Use default
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyRow>No deployment quota.</EmptyRow>
      )}
    </Box>
  )
}

function ChangePlan({
  current,
  onChange,
}: {
  current: PlanValue | undefined
  onChange: (plan: PlanValue) => Promise<boolean>
}) {
  const [picked, setPicked] = useState<PlanValue | undefined>(undefined)
  const selected = picked ?? current
  return (
    <Box title='Plan'>
      <div className='flex flex-wrap items-center gap-3 p-4'>
        <Segmented
          value={selected ?? ''}
          onValueChange={(value) => {
            if (value) setPicked(value)
          }}
          options={PLAN_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
        />
        <Button
          variant='pri'
          disabled={!selected || selected === current}
          onClick={() => {
            if (!selected) return
            void onChange(selected).then(() => setPicked(undefined))
          }}
        >
          Change plan
        </Button>
      </div>
    </Box>
  )
}

export function TenantCadence({
  view,
  onChange,
}: {
  view: CadenceView | undefined
  onChange: (cadence: CadenceValue) => Promise<boolean>
}) {
  const [picked, setPicked] = useState<CadenceValue | undefined>(undefined)
  if (!view) return null
  const selected = picked ?? view.next?.cadence ?? view.current
  return (
    <Box title='Billing cadence'>
      <div className='flex flex-col gap-3 p-4'>
        <p className='m-0 text-[13.5px]'>
          Billed {cadenceLabel(view.current).toLowerCase()} this month.
          {view.next ? (
            <span className='text-muted-foreground'> {pendingText(view.next)}.</span>
          ) : null}
        </p>
        <div className='flex flex-wrap items-center gap-3'>
          <Segmented
            value={selected}
            onValueChange={(value) => {
              if (value) setPicked(value)
            }}
            options={CADENCE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
          />
          <Button
            variant='pri'
            disabled={!canSaveCadence(view, selected)}
            onClick={() => void onChange(selected).then(() => setPicked(undefined))}
          >
            Save cadence
          </Button>
        </div>
        <p className='m-0 text-[12.5px]/[18px] text-subtle'>
          The change applies from the 1st of next month. This month keeps its cadence.
        </p>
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
          { value: 'revenue', label: 'Revenue' },
          { value: 'features', label: 'Features' },
        ]}
      />
      {p.tab === 'deployments' ? (
        <Box>
          {p.deployments.length ? (
            <DataTable
              columns={deploymentColumns}
              rows={p.deployments}
              rowKey={(d) => d.id}
              onRowClick={p.onDeployment}
            />
          ) : (
            <EmptyRow>This organisation has no deployment.</EmptyRow>
          )}
        </Box>
      ) : null}
      {p.tab === 'quotas' ? (
        <div className='flex flex-col gap-4'>
          <Quotas limits={p.limits} onSave={p.onSaveLimits} />
          {p.quotas}
        </div>
      ) : null}
      {p.tab === 'offers' ? (
        <div className='flex flex-col gap-4'>
          <ChangePlan current={p.currentPlan} onChange={p.onChangePlan} />
          {p.cadence}
          <Box title='Offers this organisation can choose'>
            <DataTable
              columns={offerColumns}
              rows={p.offers.map((o, index) => ({ ...o, index }))}
              rowKey={(o) => o.name}
            />
          </Box>
        </div>
      ) : null}
      {p.tab === 'revenue' ? p.revenue : null}
      {p.tab === 'features' ? p.features : null}
    </>
  )
}
