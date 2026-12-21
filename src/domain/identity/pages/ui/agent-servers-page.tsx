import type { ReactNode } from 'react'

import { Box, DataTable, Icon, PageHeader, StatusDot, Tag } from '@/components/mockup'
import { Button } from '@/components/ui/button'

import type { ServerRow } from '../../adapters/agent-server'
import { Mono, Sub, Subtle } from './form'

export type ServerAction = 'discover' | 'edit' | 'remove'

type ServerLine = { kind: 'builtin'; tools: number } | { kind: 'custom'; row: ServerRow }

type AgentServersPageProps = {
  top: ReactNode
  rows: ReadonlyArray<ServerRow>
  builtinTools: number
  status?: ReactNode
  busyId?: string
  onAdd: () => void
  onAction: (action: ServerAction, row: ServerRow) => void
}

const lineKey = (line: ServerLine) => (line.kind === 'builtin' ? 'ferriskey' : line.row.id)

export function AgentServersPage(props: AgentServersPageProps) {
  const lines: ServerLine[] = [
    { kind: 'builtin', tools: props.builtinTools },
    ...props.rows.map((row) => ({ kind: 'custom' as const, row })),
  ]
  return (
    <>
      <PageHeader
        title='Tool servers'
        description='Agents get their tools from these servers. FerrisKey is built in and lets agents work on users, roles and sessions. Add your own server to give agents more tools; it must speak MCP, the protocol AI agents use to call tools.'
        actions={
          <Button variant='pri' onClick={props.onAdd}>
            <Icon name='plus' />
            Add server
          </Button>
        }
      />
      {props.top}
      <Box>
        {props.status ?? (
          <DataTable
            rows={lines}
            rowKey={lineKey}
            columns={[
              {
                key: 'name',
                header: 'Server',
                cell: (line) =>
                  line.kind === 'builtin' ? (
                    <span className='inline-flex items-center gap-2 font-medium'>
                      FerrisKey <Tag tone='br'>Built in</Tag>
                    </span>
                  ) : (
                    <>
                      <span className='font-medium'>{line.row.name}</span>
                      <div>
                        <Mono muted>{line.row.url}</Mono>
                      </div>
                    </>
                  ),
              },
              {
                key: 'status',
                header: 'Status',
                cell: (line) =>
                  line.kind === 'builtin' ? (
                    <Subtle>Provided by Autharie</Subtle>
                  ) : (
                    <>
                      <StatusDot tone={line.row.enabled ? line.row.status.tone : 'neutral'}>
                        {line.row.enabled ? line.row.status.label : 'Turned off'}
                      </StatusDot>
                      {line.row.checked ? (
                        <Sub>Checked {line.row.checked.toLowerCase()}</Sub>
                      ) : null}
                      {line.row.message ? <Sub>{line.row.message}</Sub> : null}
                    </>
                  ),
              },
              {
                key: 'tools',
                header: 'Tools',
                hideOnMobile: true,
                cell: (line) => (
                  <Subtle>{line.kind === 'builtin' ? line.tools : line.row.tools}</Subtle>
                ),
              },
              {
                key: 'actions',
                header: '',
                align: 'right',
                cell: (line) =>
                  line.kind === 'builtin' ? null : (
                    <div className='flex justify-end gap-1'>
                      <Button
                        size='sm'
                        variant='ghost'
                        disabled={props.busyId === line.row.id}
                        onClick={() => props.onAction('discover', line.row)}
                      >
                        {line.row.toolList.length ? 'Refresh tools' : 'Load tools'}
                      </Button>
                      <Button
                        size='sm'
                        variant='ghost'
                        onClick={() => props.onAction('edit', line.row)}
                      >
                        Details
                      </Button>
                      <Button
                        size='sm'
                        variant='outlineDanger'
                        onClick={() => props.onAction('remove', line.row)}
                      >
                        Remove
                      </Button>
                    </div>
                  ),
              },
            ]}
          />
        )}
      </Box>
    </>
  )
}
