import type { ReactNode } from 'react'

import { Box, CopyButton, DataTable, Icon, StatusDot } from '@/components/mockup'
import { toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import type { ServerRow } from '../../adapters/agent-server'
import { Mono, Subtle } from './form'

export type ServerAction = 'discover' | 'edit' | 'remove'

type AgentServersBoxProps = {
  rows: ReadonlyArray<ServerRow>
  status?: ReactNode
  busyId?: string
  onRegister: () => void
  onAction: (action: ServerAction, row: ServerRow) => void
}

export function AgentServersBox(props: AgentServersBoxProps) {
  return (
    <Box
      title='MCP servers'
      actions={
        <Button size='sm' onClick={props.onRegister}>
          <Icon name='plus' />
          Register server
        </Button>
      }
    >
      {props.status ?? (
        <DataTable
          rows={[...props.rows]}
          rowKey={(row) => row.id}
          columns={[
            {
              key: 'name',
              header: 'Server',
              cell: (row) => (
                <>
                  {row.name}
                  <div>
                    <Mono muted>{row.slug}</Mono>
                  </div>
                  <div>
                    <Mono muted>{row.url}</Mono>
                  </div>
                  {row.mcpUrl ? (
                    <div>
                      <CopyButton value={row.mcpUrl} onCopied={() => toast('Copied')} />
                    </div>
                  ) : null}
                </>
              ),
            },
            {
              key: 'enabled',
              header: 'Enabled',
              hideOnMobile: true,
              cell: (row) => (
                <StatusDot tone={row.enabled ? 'ok' : 'neutral'}>
                  {row.enabled ? 'Enabled' : 'Disabled'}
                </StatusDot>
              ),
            },
            {
              key: 'discovery',
              header: 'Discovery',
              cell: (row) => (
                <>
                  <StatusDot tone={row.status.tone}>{row.status.label}</StatusDot>
                  <div>
                    <Subtle>{row.message ? `${row.tools} · ${row.message}` : row.tools}</Subtle>
                  </div>
                </>
              ),
            },
            {
              key: 'actions',
              header: '',
              align: 'right',
              cell: (row) => (
                <div className='flex justify-end gap-1'>
                  <Button
                    size='sm'
                    variant='ghost'
                    disabled={props.busyId === row.id}
                    onClick={() => props.onAction('discover', row)}
                  >
                    Discover tools
                  </Button>
                  <Button size='sm' variant='ghost' onClick={() => props.onAction('edit', row)}>
                    Edit
                  </Button>
                  <Button
                    size='sm'
                    variant='outlineDanger'
                    onClick={() => props.onAction('remove', row)}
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
  )
}
