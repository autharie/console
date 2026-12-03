import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { DataTable, Icon, type Column } from '@/components/mockup'
import { toast } from '@/components/mockup/layer'
import { fmt } from '@/lib/seeded'

import type { ChangeLine, DeploymentLine, Scalar, TicketContext, TraceLine } from '../../types'

function KeyValues({ values }: { values: Record<string, Scalar> }) {
  const entries = Object.entries(values).filter(([, v]) => v !== null && v !== undefined)
  return (
    <div className='pb-1.5'>
      {entries.map(([key, value]) => (
        <div
          key={key}
          className='grid min-h-[34px] grid-cols-[140px_minmax(0,1fr)] items-center gap-3 border-b border-border py-1.5 text-[12.5px] last:border-b-0'
        >
          <span className='font-mono text-[12.5px] text-muted-foreground'>{key}</span>
          <span>{String(value)}</span>
        </div>
      ))}
    </div>
  )
}

type GroupProps = { title: string; note?: ReactNode; open?: boolean; children: ReactNode }

function Group({ title, note, open, children }: GroupProps) {
  return (
    <details open={open} className='group/sg border-t border-border first:border-t-0'>
      <summary className="flex min-h-[34px] cursor-pointer list-none items-center gap-1.5 text-[13px] font-medium before:w-2.5 before:text-subtle before:transition-transform before:content-['›'] group-open/sg:before:rotate-90 [&::-webkit-details-marker]:hidden">
        <span className='flex-1'>{title}</span>
        {note ? <span className='text-xs font-normal text-subtle'>{note}</span> : null}
      </summary>
      {children}
    </details>
  )
}

const deploymentColumns: Column<DeploymentLine>[] = [
  { key: 'id', header: 'Id', cell: (d) => <span className='font-mono text-[12.5px]'>{d.id}</span> },
  { key: 'status', header: 'Status', cell: (d) => d.status },
  { key: 'offer', header: 'Offer', cell: (d) => d.offer },
  { key: 'mau', header: 'MAU', cell: (d) => d.mau },
]

const changeColumns: Column<ChangeLine>[] = [
  {
    key: 'at',
    header: 'When',
    cell: (a) => <span className='font-mono text-[12.5px]'>{a.at}</span>,
  },
  { key: 'actor', header: 'Who', cell: (a) => a.actor },
  {
    key: 'action',
    header: 'Action',
    cell: (a) => <code className='font-mono text-xs'>{a.action}</code>,
  },
]

const traceColumns: Column<TraceLine>[] = [
  {
    key: 'op',
    header: 'Operation',
    cell: (t) => <span className='font-mono text-[12.5px]'>{t.op}</span>,
  },
  { key: 'ms', header: 'ms', cell: (t) => fmt(t.ms) },
  { key: 'status', header: 'Status', cell: (t) => t.status },
]

export function SnapshotView({ context }: { context: TicketContext }) {
  const failing = context.webhooks?.failing.map((f) => `${f.name} (${f.last_status})`).join(', ')
  return (
    <div className='grid'>
      <Group title='Organisation' open>
        <KeyValues values={context.organisation} />
      </Group>
      {context.console ? (
        <Group title='Console'>
          <KeyValues values={context.console} />
        </Group>
      ) : null}
      {context.deployment ? (
        <Group title='Deployment' open>
          <KeyValues values={context.deployment} />
        </Group>
      ) : null}
      {context.data_plane ? (
        <Group title='Data plane'>
          <KeyValues values={context.data_plane} />
        </Group>
      ) : null}
      {context.health ? (
        <Group title='Health'>
          <KeyValues values={context.health} />
        </Group>
      ) : null}
      {context.affected_application ? (
        <Group title='Application'>
          <KeyValues values={context.affected_application} />
        </Group>
      ) : null}
      {context.deployments ? (
        <Group title='Deployments' note={context.deployments.length}>
          <DataTable dense columns={deploymentColumns} rows={context.deployments} />
        </Group>
      ) : null}
      {context.billing ? (
        <Group title='Billing'>
          <KeyValues values={context.billing} />
        </Group>
      ) : null}
      {context.recent_changes?.length ? (
        <Group title='Recent changes' note={context.recent_changes.length}>
          <DataTable dense columns={changeColumns} rows={context.recent_changes} />
        </Group>
      ) : null}
      {context.webhooks ? (
        <Group title='Webhooks'>
          <KeyValues
            values={{ endpoints: context.webhooks.endpoints, failing: failing || 'none' }}
          />
        </Group>
      ) : null}
      {context.logs ? (
        <Group title='Logs, last 30 minutes' note={`${context.logs.length} lines, masked`}>
          <pre className='my-2 overflow-x-auto rounded-md border border-border bg-surface px-4 py-3.5 font-mono text-[12.5px]/[1.7]'>
            {context.logs.map((l) => `${l.t} ${l.level.padEnd(5)} ${l.msg}`).join('\n')}
          </pre>
        </Group>
      ) : null}
      {context.traces?.length ? (
        <Group title='Slow traces' note={context.traces.length}>
          <DataTable dense columns={traceColumns} rows={context.traces} />
        </Group>
      ) : null}
    </div>
  )
}

export function CopyJsonButton({ context }: { context: TicketContext }) {
  const copy = () => {
    void navigator.clipboard?.writeText(JSON.stringify(context, null, 2))
    toast('Copied')
  }
  return (
    <Button variant='ghost' size='sm' onClick={copy}>
      <Icon name='copy' />
      Copy JSON
    </Button>
  )
}
