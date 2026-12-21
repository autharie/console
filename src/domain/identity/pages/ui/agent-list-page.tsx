import type { ReactNode } from 'react'

import {
  Box,
  Callout,
  DataTable,
  FilterBar,
  Icon,
  PageHeader,
  StatusDot,
} from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import { Button } from '@/components/ui/button'
import type { Target } from '@/lib/nav'

import type { ClientAction, ClientRow } from '../../adapters/agent-client'
import { Mono, Sub, Subtle } from './form'

export type AccessFilter = 'all' | 'pending' | 'approved' | 'blocked'

type AgentListPageProps = {
  top: ReactNode
  canConnect: boolean
  pending: ReadonlyArray<ClientRow>
  rows: ReadonlyArray<ClientRow>
  counts: Record<AccessFilter, number>
  q: string
  access: AccessFilter
  truncated: boolean
  status?: ReactNode
  busyId?: string
  detail: (row: ClientRow) => Target
  allowed: (row: ClientRow) => string
  onQ: (q: string) => void
  onAccess: (access: AccessFilter) => void
  onAction: (action: ClientAction, row: ClientRow) => void
  onConnect: () => void
}

const FILTERS: ReadonlyArray<readonly [AccessFilter, string]> = [
  ['all', 'All'],
  ['pending', 'Waiting'],
  ['approved', 'Approved'],
  ['blocked', 'Blocked'],
]

export function AgentListPage(props: AgentListPageProps) {
  return (
    <>
      <PageHeader
        title='Agents'
        description='AI assistants and automated jobs that can act on this deployment, for example to look up a user or reset a password. An agent does nothing until you approve it and a policy allows what it asks.'
        actions={
          props.canConnect ? (
            <Button variant='pri' onClick={props.onConnect}>
              <Icon name='plus' />
              Connect agent
            </Button>
          ) : null
        }
      />
      {props.top}
      {props.pending.length ? (
        <section className='mb-6 rounded-lg border border-wa/35 bg-wa-soft'>
          <div className='flex min-h-12 flex-wrap items-center gap-2 border-b border-wa/25 px-4 py-2'>
            <h2 className='text-sm font-medium text-wa'>
              {props.pending.length} waiting for approval
            </h2>
            <span className='flex-1' />
            <span className='text-13 text-muted-foreground'>
              They can do nothing until you approve them.
            </span>
          </div>
          {props.pending.map((row) => (
            <div
              key={row.id}
              className='flex flex-wrap items-center gap-3 border-b border-wa/25 px-4 py-3.5 last:border-b-0'
            >
              <div className='min-w-0 flex-1'>
                <NavLink dest={props.detail(row)} className='font-medium hover:text-brand'>
                  {row.name}
                </NavLink>
                <Sub>
                  {row.kind} · asked {row.firstSeen}
                </Sub>
              </div>
              <Button
                size='sm'
                variant='pri'
                disabled={props.busyId === row.id}
                onClick={() => props.onAction('approve', row)}
              >
                Approve
              </Button>
              <Button
                size='sm'
                disabled={props.busyId === row.id}
                onClick={() => props.onAction('block', row)}
              >
                Block
              </Button>
            </div>
          ))}
        </section>
      ) : null}
      {props.status ?? (
        <>
          <FilterBar
            search={{ value: props.q, onChange: props.onQ, placeholder: 'Search agents' }}
            segmented={{
              value: props.access,
              onValueChange: props.onAccess,
              options: FILTERS.map(([value, label]) => ({
                value,
                label,
                count: props.counts[value],
              })),
            }}
          />
          {props.truncated ? (
            <Callout tone='wa' icon='tri' className='mb-3'>
              This list is partial. Only the first agents are shown.
            </Callout>
          ) : null}
          <Box>
            <DataTable
              rows={[...props.rows]}
              rowKey={(row) => row.id}
              clickable
              columns={[
                {
                  key: 'name',
                  header: 'Agent',
                  cell: (row) => (
                    <>
                      <NavLink dest={props.detail(row)} className='font-medium hover:text-brand'>
                        {row.named ? row.name : 'Unnamed agent'}
                      </NavLink>
                      {row.named ? null : (
                        <div>
                          <Mono muted>{row.id}</Mono>
                        </div>
                      )}
                    </>
                  ),
                },
                { key: 'kind', header: 'Type', hideOnMobile: true, cell: (row) => row.kind },
                {
                  key: 'status',
                  header: 'Status',
                  cell: (row) => <StatusDot tone={row.status.tone}>{row.status.label}</StatusDot>,
                },
                {
                  key: 'allowed',
                  header: 'Allowed tools',
                  hideOnMobile: true,
                  cell: (row) => <Subtle>{props.allowed(row)}</Subtle>,
                },
                {
                  key: 'seen',
                  header: 'Last seen',
                  hideOnMobile: true,
                  cell: (row) => <Subtle>{row.lastSeen}</Subtle>,
                },
                {
                  key: 'open',
                  header: '',
                  align: 'right',
                  shrink: true,
                  cell: (row) => (
                    <NavLink
                      dest={props.detail(row)}
                      aria-label={`Open ${row.name}`}
                      className='inline-grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground'
                    >
                      <Icon name='chev' />
                    </NavLink>
                  ),
                },
              ]}
            />
            {props.rows.length === 0 ? (
              <div className='px-5 py-8 text-center text-[13.5px] text-muted-foreground'>
                No agent matches these filters.
              </div>
            ) : null}
          </Box>
        </>
      )}
    </>
  )
}
