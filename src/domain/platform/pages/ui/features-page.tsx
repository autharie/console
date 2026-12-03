import type { ReactNode } from 'react'

import {
  Box,
  DataTable,
  Pagination,
  PageHeader,
  SectionTitle,
  Tag,
  type Column,
} from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import type { Tenant } from '@/domain/shared/types'
import type { Flag, FlagValue } from '../../types'
import { BackLink, DetailHeader, DetailTitle, EmptyRow, FlagKey, NameCell, Subtle } from './cells'
import {
  FeatureViewTabs,
  FlagState,
  FlagFilterBar,
  FlagValueSelect,
  RolloutBar,
  type FeatureView,
} from './flag-parts'

type Paging = {
  page: number
  pageSize: number
  total: number
  onPage: (page: number) => void
}

const pager = (p: Paging) => (
  <Pagination page={p.page} pageSize={p.pageSize} total={p.total} onPageChange={p.onPage} />
)

export type FlagListRow = { flag: Flag; on: number; off: number; rollout: number }

type ListProps = Paging & {
  rows: FlagListRow[]
  flagCount: number
  tenantCount: number
  q: string
  onQ: (q: string) => void
  filter: string
  onFilter: (filter: string) => void
  onView: (view: FeatureView) => void
  onNew: () => void
  onOpen: (flag: Flag) => void
}

const listColumns = (tenantCount: number): Column<FlagListRow>[] => [
  {
    key: 'flag',
    header: 'Flag',
    cell: (r) => <NameCell name={<FlagKey>{r.flag.key}</FlagKey>} sub={r.flag.description} />,
  },
  {
    key: 'default',
    header: 'Default',
    cell: (r) => (r.flag.defaultOn ? <Tag tone='ok'>On</Tag> : <Tag>Off</Tag>),
  },
  { key: 'on', header: 'Overrides on', align: 'right', cell: (r) => r.on },
  { key: 'off', header: 'Overrides off', align: 'right', cell: (r) => r.off },
  {
    key: 'rollout',
    header: 'Rollout',
    hideOnMobile: true,
    cell: (r) => <RolloutBar on={r.rollout} total={tenantCount} />,
  },
]

const NewFlagButton = ({ onNew }: { onNew: () => void }) => (
  <Button variant='pri' onClick={onNew}>
    New flag
  </Button>
)

export function FeaturesListPage(p: ListProps) {
  return (
    <>
      <PageHeader
        title='Features'
        description={`${p.flagCount} flags. Each one has a default that you can override, on or off, for any number of organisations.`}
        actions={<NewFlagButton onNew={p.onNew} />}
      />
      <FeatureViewTabs view='feature' onView={p.onView} />
      <FlagFilterBar
        q={p.q}
        onQ={p.onQ}
        placeholder='Search flags'
        filter={p.filter}
        onFilter={p.onFilter}
        options={[
          { value: 'all', label: 'All' },
          { value: 'on', label: 'Default on' },
          { value: 'off', label: 'Default off' },
          { value: 'ov', label: 'With overrides' },
        ]}
      />
      <Box>
        {p.rows.length ? (
          <DataTable
            columns={listColumns(p.tenantCount)}
            rows={p.rows}
            rowKey={(r) => r.flag.key}
            onRowClick={(r) => p.onOpen(r.flag)}
            footer={pager(p)}
          />
        ) : (
          <EmptyRow>No flag matches.</EmptyRow>
        )}
      </Box>
    </>
  )
}

export type TenantFlagRow = { tenant: Tenant; on: number; off: number }

type OrgsProps = Paging & {
  rows: TenantFlagRow[]
  q: string
  onQ: (q: string) => void
  onView: (view: FeatureView) => void
  onNew: () => void
  onOpen: (tenant: Tenant) => void
}

const orgColumns: Column<TenantFlagRow>[] = [
  {
    key: 'org',
    header: 'Organisation',
    cell: (r) => <NameCell name={r.tenant.name} sub={r.tenant.slug} subMono />,
  },
  { key: 'plan', header: 'Plan', cell: (r) => r.tenant.plan },
  { key: 'on', header: 'Overrides on', align: 'right', cell: (r) => r.on },
  { key: 'off', header: 'Overrides off', align: 'right', cell: (r) => r.off },
]

export function FeaturesOrgsPage(p: OrgsProps) {
  return (
    <>
      <PageHeader
        title='Features'
        description='Pick an organisation to see and change every flag for it.'
        actions={<NewFlagButton onNew={p.onNew} />}
      />
      <FeatureViewTabs view='org' onView={p.onView} />
      <FlagFilterBar q={p.q} onQ={p.onQ} placeholder='Search organisations' />
      <Box>
        {p.rows.length ? (
          <DataTable
            columns={orgColumns}
            rows={p.rows}
            rowKey={(r) => r.tenant.id}
            onRowClick={(r) => p.onOpen(r.tenant)}
            footer={pager(p)}
          />
        ) : (
          <EmptyRow>No organisation matches.</EmptyRow>
        )}
      </Box>
    </>
  )
}

export type OverrideRow = { tenant: Tenant; value: FlagValue; setBy: string }

type DetailProps = Paging & {
  flag: Flag
  followers: number
  overrideCount: number
  rows: OverrideRow[]
  q: string
  onQ: (q: string) => void
  filter: string
  onFilter: (filter: string) => void
  onBack: () => void
  onAssign: () => void
  onDelete: () => void
  onToggleDefault: () => void
  onSet: (tenantId: string, value: FlagValue) => void
  onRemove: (tenantId: string) => void
  onOpenTenant: (tenantId: string) => void
}

export function FlagDetailPage(p: DetailProps) {
  const { flag } = p
  const columns: Column<OverrideRow>[] = [
    {
      key: 'org',
      header: 'Organisation',
      cell: (r) => <NameCell name={r.tenant.name} sub={r.tenant.slug} subMono />,
    },
    {
      key: 'value',
      header: 'Value',
      cell: (r) => (
        <FlagValueSelect
          defaultOn={flag.defaultOn}
          value={r.value}
          label={`${flag.key} for ${r.tenant.name}`}
          onChange={(v) => p.onSet(r.tenant.id, v)}
        />
      ),
    },
    { key: 'by', header: 'Set by', hideOnMobile: true, cell: (r) => <Subtle>{r.setBy}</Subtle> },
    {
      key: 'open',
      header: '',
      cell: (r) => (
        <button
          type='button'
          onClick={() => p.onOpenTenant(r.tenant.id)}
          className='cursor-pointer border-0 bg-transparent p-0 text-muted-foreground hover:text-brand'
        >
          Open
        </button>
      ),
    },
    {
      key: 'remove',
      header: '',
      cell: (r) => (
        <Button
          variant='ghost'
          size='sm'
          className='text-er'
          onClick={() => p.onRemove(r.tenant.id)}
        >
          Remove
        </Button>
      ),
    },
  ]
  return (
    <>
      <DetailHeader
        title={
          <DetailTitle
            back={<BackLink label='← Features' onClick={p.onBack} />}
            title={<FlagKey large>{flag.key}</FlagKey>}
            sub={flag.description}
          />
        }
        actions={
          <>
            <Button variant='pri' onClick={p.onAssign}>
              Assign to organisations…
            </Button>
            <Button variant='outlineDanger' onClick={p.onDelete}>
              Delete flag…
            </Button>
          </>
        }
      />
      <Box title='Default'>
        <div className='flex items-center gap-4 px-4 py-3.5'>
          <span className='flex-1'>
            <span className='font-medium'>
              {flag.defaultOn ? 'On' : 'Off'} for everyone without an override
            </span>
            <span className='block text-[12.5px]/[18px] text-subtle'>
              {p.followers} organisation{p.followers === 1 ? ' follows' : 's follow'} the default
            </span>
          </span>
          <Switch
            checked={flag.defaultOn}
            aria-label='Default'
            onCheckedChange={p.onToggleDefault}
          />
        </div>
      </Box>
      <SectionTitle
        title='Overrides'
        description={`${p.overrideCount} organisation${p.overrideCount === 1 ? ' differs' : 's differ'} from the default.`}
      />
      <FlagFilterBar
        q={p.q}
        onQ={p.onQ}
        placeholder='Search organisations'
        filter={p.filter}
        onFilter={p.onFilter}
        options={[
          { value: 'all', label: 'All' },
          { value: 'on', label: 'On' },
          { value: 'off', label: 'Off' },
        ]}
      />
      <Box>
        {p.rows.length ? (
          <DataTable
            columns={columns}
            rows={p.rows}
            rowKey={(r) => r.tenant.id}
            footer={pager(p)}
          />
        ) : (
          <EmptyRow>
            {p.overrideCount
              ? 'No override matches.'
              : 'No override. Every organisation follows the default.'}
          </EmptyRow>
        )}
      </Box>
    </>
  )
}

export type TenantFlagValueRow = {
  flag: Flag
  effective: boolean
  overridden: boolean
  value: FlagValue
}

type TenantFlagsProps = Paging & {
  rows: TenantFlagValueRow[]
  overrides: number
  flagCount: number
  tenantName: string
  q: string
  onQ: (q: string) => void
  filter: string
  onFilter: (filter: string) => void
  onSet: (flagKey: string, value: FlagValue) => void
}

export function TenantFlags(p: TenantFlagsProps): ReactNode {
  const columns: Column<TenantFlagValueRow>[] = [
    {
      key: 'flag',
      header: 'Flag',
      cell: (r) => <NameCell name={<FlagKey>{r.flag.key}</FlagKey>} sub={r.flag.description} />,
    },
    {
      key: 'effective',
      header: 'Effective',
      cell: (r) => <FlagState on={r.effective} overridden={r.overridden} />,
    },
    {
      key: 'value',
      header: 'Value',
      cell: (r) => (
        <FlagValueSelect
          defaultOn={r.flag.defaultOn}
          value={r.value}
          label={`${r.flag.key} for ${p.tenantName}`}
          onChange={(v) => p.onSet(r.flag.key, v)}
        />
      ),
    },
  ]
  return (
    <>
      <p className='m-0 mb-3 text-muted-foreground'>
        {p.overrides} override{p.overrides === 1 ? '' : 's'} out of {p.flagCount} flags.
      </p>
      <FlagFilterBar
        q={p.q}
        onQ={p.onQ}
        placeholder='Search flags'
        filter={p.filter}
        onFilter={p.onFilter}
        options={[
          { value: 'all', label: 'All' },
          { value: 'ov', label: 'Overridden' },
          { value: 'on', label: 'On' },
          { value: 'off', label: 'Off' },
        ]}
      />
      <Box>
        {p.rows.length ? (
          <DataTable columns={columns} rows={p.rows} rowKey={(r) => r.flag.key} footer={pager(p)} />
        ) : (
          <EmptyRow>No flag matches.</EmptyRow>
        )}
      </Box>
    </>
  )
}
