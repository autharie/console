import { Box, EmptyState, FilterBar, Icon, PageHeader, Pagination } from '@/components/mockup'
import type { MenuEntry } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import type { Deployment } from '@/domain/shared/types'

import { DeploymentsTable } from './deployments-table'
import { NewDeploymentButton } from './overview-view'

export type DeploymentFilter = 'all' | 'att' | 'old'

type DeploymentsViewProps = {
  orgId: string
  rows: ReadonlyArray<Deployment>
  counts: Record<DeploymentFilter, number>
  filter: DeploymentFilter
  q: string
  page: number
  pageSize: number
  total: number
  onFilterChange: (filter: DeploymentFilter) => void
  onQueryChange: (q: string) => void
  onPageChange: (page: number) => void
  onUpgradeAll: () => void
  onOpen: (deployment: Deployment) => void
  menuFor: (deployment: Deployment) => ReadonlyArray<MenuEntry>
  onRetry: (deployment: Deployment) => void
  onContactSupport: () => void
}

export function DeploymentsView(props: DeploymentsViewProps) {
  const { filter, counts } = props
  return (
    <>
      <PageHeader
        title='Deployments'
        description='Each deployment runs one identity provider on a data plane.'
        actions={<NewDeploymentButton orgId={props.orgId} />}
      />
      <FilterBar
        actions={
          filter === 'old' ? (
            <Button onClick={props.onUpgradeAll}>Upgrade all to 0.9.2…</Button>
          ) : null
        }
      >
        <Segmented<DeploymentFilter>
          value={filter}
          onValueChange={props.onFilterChange}
          options={[
            { value: 'all', label: 'All', count: counts.all },
            { value: 'att', label: 'Needs attention', count: counts.att },
            { value: 'old', label: 'Outdated', count: counts.old },
          ]}
        />
        <div className='relative w-[min(260px,100%)]'>
          <Icon
            name='search'
            className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-subtle'
          />
          <Input
            value={props.q}
            onChange={(e) => props.onQueryChange(e.target.value)}
            placeholder='Search by name or region'
            aria-label='Search by name or region'
            className='h-8 pl-8'
          />
        </div>
      </FilterBar>
      <Box>
        {props.rows.length ? (
          <>
            <DeploymentsTable
              deployments={props.rows}
              onOpen={props.onOpen}
              menuFor={props.menuFor}
              onRetry={props.onRetry}
              onContactSupport={props.onContactSupport}
            />
            <Pagination
              page={props.page}
              pageSize={props.pageSize}
              total={props.total}
              onPageChange={props.onPageChange}
            />
          </>
        ) : (
          <EmptyState>
            No deployment matches these filters.{' '}
            <Button size='sm' onClick={() => props.onFilterChange('all')}>
              Reset filters
            </Button>
          </EmptyState>
        )}
      </Box>
    </>
  )
}
