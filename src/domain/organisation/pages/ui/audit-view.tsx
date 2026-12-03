import { Box, DataTable, EmptyState, FilterBar, PageHeader, Pagination } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Segmented } from '@/components/ui/segmented'

import { AUDIT_DAYS, type AuditDays } from '../../data/audit'
import type { AuditEvent } from '../../types'
import { toChoices } from '../../lib/choices'
import { SelectInput } from './form-parts'

type AuditViewProps = {
  rows: ReadonlyArray<AuditEvent>
  total: number
  page: number
  pageSize: number
  actor: string
  actors: ReadonlyArray<string>
  deployment: string
  days: AuditDays
  deploymentNames: ReadonlyArray<string>
  onActorChange: (actor: string) => void
  onDeploymentChange: (deployment: string) => void
  onDaysChange: (days: AuditDays) => void
  onPageChange: (page: number) => void
  onOpen: (event: AuditEvent) => void
  onExport: () => void
}

export const ALL_DEPLOYMENTS = 'All deployments'

export function AuditView(props: AuditViewProps) {
  return (
    <>
      <PageHeader
        title='Audit logs'
        description='Every change made in this organisation, by a person, an API token or Autharie.'
        actions={<Button onClick={props.onExport}>Export CSV</Button>}
      />
      <FilterBar>
        <div className='w-[190px]'>
          <SelectInput
            label='Actor'
            value={props.actor}
            choices={toChoices(props.actors)}
            onValueChange={props.onActorChange}
          />
        </div>
        <div className='w-[180px]'>
          <SelectInput
            label='Deployment'
            value={props.deployment}
            choices={toChoices([ALL_DEPLOYMENTS, ...props.deploymentNames])}
            onValueChange={props.onDeploymentChange}
          />
        </div>
        <Segmented<AuditDays>
          value={props.days}
          onValueChange={props.onDaysChange}
          options={AUDIT_DAYS.map((d) => ({ value: d, label: `${d} days` }))}
        />
      </FilterBar>
      <Box>
        {props.rows.length ? (
          <DataTable
            rows={[...props.rows]}
            rowKey={(e) => e.id}
            onRowClick={props.onOpen}
            columns={[
              {
                key: 'time',
                header: 'Time',
                cell: (e) => <span className='font-mono text-[12.5px]'>{e.time}</span>,
              },
              { key: 'actor', header: 'Actor', cell: (e) => e.actor },
              {
                key: 'action',
                header: 'Action',
                cell: (e) => (
                  <code className='rounded bg-muted px-[5px] py-px font-mono text-12-5'>
                    {e.action}
                  </code>
                ),
              },
              {
                key: 'target',
                header: 'Target',
                hideOnMobile: true,
                cell: (e) => <span className='text-muted-foreground'>{e.target}</span>,
              },
              {
                key: 'source',
                header: 'Source',
                hideOnMobile: true,
                cell: (e) => <span className='text-subtle'>{e.source}</span>,
              },
            ]}
            footer={
              <Pagination
                page={props.page}
                pageSize={props.pageSize}
                total={props.total}
                onPageChange={props.onPageChange}
              />
            }
          />
        ) : (
          <EmptyState>No event matches these filters.</EmptyState>
        )}
      </Box>
    </>
  )
}
