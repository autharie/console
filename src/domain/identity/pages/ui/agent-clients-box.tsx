import type { ReactNode } from 'react'

import { Box, Callout, DataTable, StatusDot } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'

import type { ClientAction, ClientRow } from '../../adapters/agent-client'
import { Mono, Subtle } from './form'

type AgentClientsBoxProps = {
  rows: ReadonlyArray<ClientRow>
  approvalRequired: boolean
  truncated: boolean
  status?: ReactNode
  busyId?: string
  switching: boolean
  ready: boolean
  onApprovalRequired: (value: boolean) => void
  onAction: (action: ClientAction, row: ClientRow) => void
}

const ACTION_LABEL: Record<ClientAction, string> = {
  approve: 'Approve',
  block: 'Block',
  unblock: 'Unblock',
  rotate: 'Rotate secret',
  delete: 'Delete',
}

export function AgentClientsBox(props: AgentClientsBoxProps) {
  return (
    <Box
      title='Connected agents'
      actions={
        <label className='flex items-center gap-2 text-[13px] text-muted-foreground'>
          Require approval for new agents
          <Switch
            checked={props.approvalRequired}
            disabled={props.switching || !props.ready}
            onCheckedChange={props.onApprovalRequired}
          />
        </label>
      }
    >
      {props.truncated ? (
        <Callout tone='wa' icon='tri' className='m-4'>
          This list is partial. Only the first agents are shown.
        </Callout>
      ) : null}
      {props.status ?? (
        <DataTable
          rows={[...props.rows]}
          rowKey={(row) => row.id}
          columns={[
            {
              key: 'name',
              header: 'Agent',
              cell: (row) => (
                <>
                  {row.name}
                  {row.name !== row.id ? (
                    <div>
                      <Mono>{row.id}</Mono>
                    </div>
                  ) : null}
                </>
              ),
            },
            { key: 'kind', header: 'Kind', hideOnMobile: true, cell: (row) => row.kind },
            { key: 'source', header: 'Source', hideOnMobile: true, cell: (row) => row.source },
            {
              key: 'access',
              header: 'Access',
              cell: (row) => <StatusDot tone={row.status.tone}>{row.status.label}</StatusDot>,
            },
            {
              key: 'seen',
              header: 'Last seen',
              hideOnMobile: true,
              cell: (row) => <Subtle>{row.lastSeen}</Subtle>,
            },
            {
              key: 'actions',
              header: '',
              align: 'right',
              cell: (row) => (
                <div className='flex justify-end gap-1'>
                  {row.actions.map((action) => (
                    <Button
                      key={action}
                      size='sm'
                      variant={action === 'delete' ? 'outlineDanger' : 'ghost'}
                      disabled={props.busyId === row.id}
                      onClick={() => props.onAction(action, row)}
                    >
                      {ACTION_LABEL[action]}
                    </Button>
                  ))}
                </div>
              ),
            },
          ]}
        />
      )}
    </Box>
  )
}
